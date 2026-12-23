import { makeFinds, glints } from './models.js'
import { fieldHud } from './hud.js'

const { min, max, hypot, cos, sin, PI, atan2 } = Math
const finds = {
  parrot: {
    title: 'A debtor on the wing',
    text: 'An escaped parrot scolds the constable in its master’s voice. “Pay you on Friday! Pay you on Friday!”',
    kind: 'observation',
    tags: ['parrot', 'debt', 'comedy', 'voice'],
  },
  chest: {
    title: 'The wrong twin',
    text: 'In a playbook tucked beneath the linen, the twins exchange caps at a hanging. A hand in the margin asks, “Which of them does the mother kiss?”',
    kind: 'text',
    tags: ['twins', 'disguise', 'tragedy', 'family', 'playbook'],
  },
}

export function flight(t) {
  // Slower turns at both ends leave time to line up a jump.
  const a = (t * PI) / 6
  return {
    x: -21.15 - 5.85 * cos(a),
    y: 1.965 + 0.136 * sin(t * 3.1) + 0.12 * sin(a),
    z: 1.7 + 1.86 * sin(a),
    yaw: atan2(5.85 * sin(a), 1.86 * cos(a)),
  }
}

function bend(will, amount, time, pace, cover = 0) {
  // Leave the ankle at its current height and stride offset as the hips drop.
  const { hips, spine, head, limbs, L } = will
  const move = min(1, pace)
  const breath = sin(time * 3.4)
  const lead = sin(limbs[0].thigh.rotation.x - limbs[1].thigh.rotation.x)
  const watch = (1 - move) * sin(1.4 * time) ** 5
  const drop = (0.181 + 0.038 * cover + 0.012 * breath - 0.025 * lead * lead) * amount
  hips.position.y -= drop
  spine.rotation.x += (0.35 + 0.15 * move + 0.04 * breath) * amount
  spine.rotation.y += (0.14 * lead + 0.13 * watch - 0.18 * cover) * amount
  spine.rotation.z -= (0.09 * lead + 0.07 * cover) * amount
  head.rotation.x -= (0.28 + 0.11 * move) * amount
  head.rotation.y += (0.26 * watch - 0.16 * lead + 0.32 * cover) * amount
  for (const { thigh, knee, ankle, shoulder, elbow, wrist, d } of limbs) {
    const a = thigh.rotation.x,
      b = a + knee.rotation.x
    const down = L * (cos(a) + cos(b)) - drop
    const side = L * (sin(a) + sin(b))
    const half = Math.acos(min(1, hypot(down, side) / (2 * L)))
    const angle = atan2(side, down)
    thigh.rotation.x = angle - half
    knee.rotation.x = half * 2
    ankle.rotation.x += b - angle - half
    const high = d < 0 ? cover : 0
    shoulder.rotation.x += (0.13 - 0.26 * d + 0.22 * d * lead - 1.25 * high) * amount
    shoulder.rotation.z += d * (0.15 + 0.1 * move) * amount
    elbow.rotation.x -= (0.51 + 0.17 * d + 0.39 * high) * amount
    wrist.rotation.z += d * amount * (0.19 + 0.49 * high)
  }
}

function sound(findTone, rarity) {
  const bus = findTone?.()
  if (!bus) return
  const { ctx, output } = bus
  const rare = rarity === 'rare'
  const notes = rare ? [523.25, 659.25, 783.99, 1174.66, 1567.98] : [523.25, 659.25]
  notes.forEach((hz, i) => {
    const time = ctx.currentTime + i * (rare ? 0.078 : 0.113)
    for (const harmonic of [1, 2.008]) {
      const voice = ctx.createOscillator(),
        gain = ctx.createGain()
      const duration = (rare ? 0.68 : 0.32) / harmonic
      voice.frequency.value = hz * harmonic
      gain.gain.setValueAtTime(0.0001, time)
      gain.gain.exponentialRampToValueAtTime((rare ? 0.15 : 0.102) / harmonic ** 2, time + 0.009)
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration)
      voice.connect(gain).connect(output)
      voice.start(time)
      voice.stop(time + duration + 0.01)
    }
  })
}

export function installField({
  THREE: T,
  scene,
  collect,
  has,
  openBook,
  openDesk,
  openWill,
  market,
  findTone,
}) {
  const hud = fieldHud(key)
  const { root, bird, wings, birdShade, coffer, lid } = makeFinds(T)
  const glint = glints(T, root)
  const birdStar = glint.marker(),
    chestStar = glint.marker()
  const point = new T.Vector3()
  root.name = 'Encounters'
  root.visible = false
  scene.add(root)

  let stance = '',
    clue = null, // { text, meter } for the line under the picture
    coffered = null, // how far off the shut coffer is, when it is in reach
    allowed = false,
    blocked = true
  let cover = 0,
    crouch = 0,
    clock = 0,
    opened = has('chest') ? 1 : 0
  let cast, pair

  function key(code, down = true) {
    if (blocked || !down) return false
    if (code === 'KeyL') openBook()
    else if (code === 'KeyU') openDesk()
    else if (code === 'KeyI') openWill()
    else if (!allowed) return false
    else if (code === 'KeyZ') stance = stance === 'sneak' ? '' : 'sneak'
    else if (code === 'Escape' && stance) stance = ''
    else return false
    return true
  }

  function keep(id) {
    if (has(id)) return
    if (id === 'parrot') glint.burst(bird.position)
    else if (id === 'chest') glint.burst(point.copy(coffer.position).setY(0.36))
    collect(
      {
        id,
        place: 'St Helen’s',
        source: 'Imagined encounter',
        rarity: 'rare',
        ...finds[id],
      },
      id === 'parrot' ? 'quiet' : undefined,
    )
  }

  // The two at the pump go back to their day.
  function release() {
    if (pair) {
      pair.free(pair.a)
      pair.free(pair.b)
    }
    pair = null
  }

  // Nan at the pump and Isabel beside her whisper until Will overhears
  // them. The host keeps them there (`hold`) and lets them go (`free`).
  function stage(frame) {
    const a = frame.residents.find((m) => m.story === 'pump')
    const b = frame.residents.find((m) => m.story === 'note')
    if (!a || !b || has('whisper') || !frame.hold) return
    pair = { a, b, free: frame.free }
    frame.hold(a, -20.36, 10.16, b)
    frame.hold(b, -19.56, 8.3, a)
  }

  // Their talk, for Will to listen to (src/ideas/listen.js).
  function talks() {
    if (has('whisper') || !root.visible) return market?.talks() || []
    if (!pair) return []
    return [{ choices: ['whisper'], two: [pair.a, pair.b], done: () => {
      glint.burst(point.set(pair.a.x, 1.8, pair.a.z))
      release()
    } }]
  }

  function update(frame) {
    const { district, p, cam, will, traveller, dt, residents, mode, hidden, ride } = frame
    // A conversation or an errand brings Will out of hiding. Checking
    // the map, guide or settings lets him stay behind the hanging.
    const canHide = district?.yard || !mode || mode === 'atlas' || mode === 'help' || mode === 'settings'
    blocked = !!(mode || (hidden && !canHide) || ride)
    const helen = district?.id === 'helen'
    if (cast !== residents) {
      release()
      clock = 0
      cast = residents
      if (helen && cast) stage(frame)
    }
    const household = district?.house?.active
    const close = helen && !household && !district.roomAt(p.x,p.z)
    allowed = !ride && !(helen && district.roomAt(p.x,p.z)?.key === 'chamber')
    clue = coffered = null
    root.visible = close && allowed && !hidden
    if (!allowed || blocked) {
      if (!allowed || !canHide) {
        stance = ''
        cover = crouch = 0
      }
      if (blocked) hud.hide()
      else hud.show(false, '')
      return
    }

    if (frame.city) {
      const w = frame.city.world.will
      const quiet = !!stance && !w.motion.air && !w.motion.climb
      crouch += ((quiet ? 1 : 0) - crouch) * (1 - Math.exp(-dt * 13))
      if (crouch > 0.001 && !w.motion.air && !w.motion.climb) {
        bend(will, crouch, frame.t, w.speed)
        cam.position.y -= 0.21 * crouch
      }
      if (hidden) hud.hide()
      else hud.show(true, stance)
      return
    }
    clock += dt
    const air = traveller.motion?.air || (!district?.yard && traveller.y > 0.06) || district?.yard?.busy
    const quiet = !!stance && !air && hypot(traveller.vx, traveller.vz) < 1.4
    crouch += ((quiet ? 1 : 0) - crouch) * (1 - Math.exp(-dt * 13))
    if (crouch > 0.001 && !air) {
      cover += ((district?.yard?.hidden || district?.house?.concealed ? 1 : 0) - cover) * (1 - Math.exp(-10 * dt))
      bend(will, crouch, frame.t, traveller.speed, cover)
      cam.position.y = max(0.18, cam.position.y - 0.24 * crouch)
    }
    if (district?.yard || (!household && !close)) {
      if (hidden) hud.hide()
      else hud.show(true, stance)
      return
    }
    if (household) {
      if (hidden) hud.hide()
      else hud.show(true, stance)
      const { message, progress } = district.house
      if (message && !hidden) clue = { text: message, meter: progress }
      return
    }
    const range = (v) => hypot(p.x - v.x, p.z - v.z)
    glint.step(dt)
    const flightPath = flight(clock)
    bird.visible = birdShade.visible = !has('parrot')
    bird.position.set(flightPath.x, flightPath.y, flightPath.z)
    bird.rotation.set(0.062 * sin(5 * clock), flightPath.yaw, 0.158 * cos((PI * clock) / 6), 'YXZ')
    wings[0].rotation.z = -(0.147 + 0.83 * sin(16 * clock))
    wings[1].rotation.z = -wings[0].rotation.z
    birdShade.position.copy(bird.position).setY(0.012)
    birdStar(bird.position, 0.575, clock, 0.55, bird.visible)
    if (bird.visible && air && traveller.y >= 0.32 && range(bird.position) < 1.45) {
      keep('parrot')
      bird.visible = birdShade.visible = false
    }

    const unopened = !has('chest')
    opened = min(1, opened + dt * (unopened ? 0 : 2.3))
    lid.rotation.x = -1.91 * (1 - (1 - opened) ** 3)
    const boxRange = range(coffer.position)
    chestStar(coffer.position, 0.688, clock, 0.45, unopened && boxRange < 5.45)

    if (has('whisper')) release()
    if (unopened && boxRange < 1.8 && !air) coffered = boxRange
    else if (bird.visible && !hidden && range(bird.position) < 5.85) clue = { text: 'Jump into the parrot’s path.' }
    if (hidden) hud.hide()
    else hud.show(true, stance)
  }

  function dispose() {
    release()
    hud.dispose()
    root.removeFromParent()
    const materials = new Set()
    root.traverse((node) => {
      if (node.isMesh) node.geometry.dispose()
      if (node.material) materials.add(node.material)
    })
    materials.forEach((m) => {
      m.map?.dispose()
      m.dispose()
    })
  }
  return {
    update,
    key,
    talks,
    // The coffer by the wall, for the one key that keeps things (src/ideas/).
    offers: () =>
      coffered === null
        ? []
        : [{
            // Offered only from beside it, and then before the washing on
            // the line next to it.
            key: 'chest', kind: 'look', d: coffered, reach: 3.6, name: 'the coffer', label: 'Open the coffer',
            m: { x: coffer.position.x, y: coffer.position.y, z: coffer.position.z, r: 0.5, tall: 0.6, still: true },
            part: { start: () => keep('chest') },
          }],
    // What he must do here, for the line under the picture (src/game/hud.js).
    get clue() {
      return clue
    },
    crouching: () => !!stance,
    sneaking: () => stance === 'sneak',
    active: () => !!stance,
    chime: (rarity) => sound(findTone, rarity),
    dispose,
  }
}
