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
  snail: {
    title: 'A tenant who owns his house',
    text: 'A snail goes over a leaf, dragging a gleam of silver. The slowest tenant in the parish is the only one who needs no landlord.',
    kind: 'observation',
    tags: ['snail', 'home', 'pastoral', 'nature'],
  },
  whisper: {
    title: 'A bridegroom sewn into a coat',
    text: 'Nan whispered to Isabel at the pump, “She sewed the silver in his lining.” “And did he marry her?” “No, but his brother borrowed the coat.”',
    kind: 'voice',
    tags: ['secret', 'disguise', 'marriage', 'comedy', 'silver'],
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

export function overheard(p, a, b, quiet) {
  const sees = (eye, other) => {
    const x = p.x - eye.x,
      z = p.z - eye.z
    const dx = other.x - eye.x,
      dz = other.z - eye.z
    return x * dx + z * dz > 0.62 * hypot(dx, dz) * hypot(x, z)
  }
  const range = min(hypot(p.x - a.x, p.z - a.z), hypot(p.x - b.x, p.z - b.z))
  if (range > 6.25) return ''
  if (range > 3.85) return 'near'
  if (!quiet) return 'noisy'
  if (range < 1.1 || sees(a, b) || sees(b, a)) return 'seen'
  return 'clear'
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
  const { root, bird, wings, birdShade, snail, feelers, snailShade, coffer, lid } = makeFinds(T)
  const glint = glints(T, root)
  const birdStar = glint.marker(),
    shellStar = glint.marker(),
    chestStar = glint.marker(),
    whisperStar = glint.marker()
  const aim = new T.Object3D(),
    point = new T.Vector3()
  root.name = 'Commonplace encounters'
  root.visible = false
  scene.add(root)

  let stance = '',
    prompt = '',
    allowed = false,
    blocked = true
  let cover = 0,
    crouch = 0,
    focus = 0,
    listen = 0,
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
    else if (code === 'KeyP' && root.visible) stance = stance === 'look' ? '' : 'look'
    else if (code === 'Escape' && stance) stance = ''
    else if (code === 'Enter' && prompt) keep(prompt)
    else return false
    return true
  }

  function keep(id) {
    if (has(id)) return
    if (id === 'snail') {
      glint.burst(point.copy(snail.position).setY(0.1), false, 0.18)
      stance = ''
    } else if (id === 'parrot') glint.burst(bird.position)
    else if (id === 'chest') glint.burst(point.copy(coffer.position).setY(0.36))
    else if (id === 'whisper') glint.burst(point.copy(pair.a.root.position).setY(1.8))
    prompt = ''
    collect(
      {
        id,
        place: 'St Helen’s',
        source: 'Imagined encounter',
        rarity: id === 'snail' ? 'common' : 'rare',
        ...finds[id],
      },
      id === 'parrot' || id === 'whisper' ? 'quiet' : undefined,
    )
  }

  function release() {
    // assignCast reuses the same bodies across districts. Never put an old
    // walking route on a body already reassigned by the host.
    if (pair?.b.story === 'note' && !pair.b.path) pair.b.path = pair.route
    pair = null
    listen = 0
  }

  function stage(residents) {
    const a = residents.find((m) => m.story === 'pump')
    const b = residents.find((m) => m.story === 'note')
    if (!a || !b || has('whisper')) return
    pair = { a, b, route: b.path }
    b.path = null
    b.root.position.set(-19.56, 0.003, 8.3)
    b.shade?.position.set(-19.56, 0.006, 8.3)
  }

  function eavesdrop(p, dt, quiet) {
    whisperStar(null, 0, clock, 0, false)
    if (has('whisper')) release()
    if (!pair) return ''
    const { a, b } = pair
    const first = a.root.position,
      second = b.root.position
    const angle = atan2(second.x - first.x, second.z - first.z)
    a.root.rotation.y = angle
    b.root.rotation.y = angle + PI
    const d = hypot(first.x - p.x, first.z - p.z)
    whisperStar(first, 2.07, clock, 0.59, d < 22)
    const state = overheard(p, first, second, quiet)
    listen = state === 'clear' ? listen + dt : 0
    if (listen >= 1.65) {
      keep('whisper')
      release()
      return ''
    }
    if (state === 'noisy') return 'They hear you. Sneak up to the pump.'
    if (state === 'seen') return 'They see you. Slip out to one side.'
    if (state === 'near') return 'Sneak closer to hear the whisper.'
    if (listen) return listen < 0.82 ? '“She sewed the silver…”' : '“…in his lining.”'
    return ''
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
      if (helen && cast) stage(cast)
    }
    const trading = !!frame.city && !district.roomAt(p.x, p.z)
    const household = district?.house?.active
    const close = helen && !household && !district.roomAt(p.x,p.z)
    allowed = !ride && !(helen && district.roomAt(p.x,p.z)?.key === 'chamber')
    prompt = ''
    root.visible = close && allowed && !hidden
    if (!allowed || blocked) {
      if (!allowed || !canHide) {
        stance = ''
        cover = crouch = focus = listen = 0
      }
      if (blocked) hud.hide()
      else hud.show(false, '')
      return
    }

    if (frame.city) {
      if (stance === 'look') stance = ''
      const w = frame.city.world.will
      const quiet = !!stance && !w.motion.air && !w.motion.climb
      crouch += ((quiet ? 1 : 0) - crouch) * (1 - Math.exp(-dt * 13))
      if (crouch > 0.001 && !w.motion.air && !w.motion.climb) {
        bend(will, crouch, frame.t, w.speed)
        cam.position.y -= 0.21 * crouch
      }
      const { message, amount } = market.listen(frame, trading && quiet && w.y<.15 && w.speed < 1.45)
      if (hidden) hud.hide()
      else hud.show(true, stance, frame.filching || (message && frame.city.moves.guide()) ? '' : message, '', false, amount, false)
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
      stance = stance === 'sneak' ? stance : ''
      if (hidden) hud.hide()
      else hud.show(true, stance, '', '', false, 0, false)
      return
    }
    if (household) {
      if (stance === 'look') stance = ''
      if (hidden) hud.hide()
      else hud.show(true, stance, frame.filching ? '' : district.house.message, '', false, district.house.progress, false)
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

    snail.position.set(-29 + 0.197 * sin(clock * 0.26), 0.004, 3.3 + 0.04 * sin(clock * 0.74))
    snail.rotation.y = 0.13 * sin(clock * 0.37)
    feelers.rotation.z = 0.114 * sin(clock * 2.52)
    snailShade.position.copy(snail.position).setY(0.008)
    const looking = stance === 'look' && !air
    const gap = range(snail.position)
    const lock = looking && gap < 4.26 && !has('snail') && hypot(traveller.vx, traveller.vz) < 0.3
    focus += ((lock ? 1 : 0) - focus) * (1 - Math.exp(-dt * 6.5))
    shellStar(snail.position, 0.38, clock, 0.29, looking && gap < 12 && focus < 0.45 && !has('snail'))
    if (focus > 0.005) {
      const close = snail.position
      const distance = max(0.46, 0.193 / (Math.tan((cam.fov * PI) / 360) * cam.aspect))
      aim.position.set(close.x + 0.165 * distance, 0.071 + 0.33 * distance, close.z + distance)
      aim.lookAt(point.set(close.x + 0.019, 0.071, close.z))
      // A camera points along its local -Z axis.
      aim.rotateY(PI)
      cam.position.lerp(aim.position, focus)
      cam.quaternion.slerp(aim.quaternion, focus)
      if (focus > 0.12) will.root.visible = false
    }

    const words = eavesdrop(p, dt, quiet)
    let message = '',
      action = ''
    if (lock && focus > 0.93) {
      prompt = 'snail'
      action = 'Keep the snail'
    } else if (unopened && boxRange < 1.8 && !air) {
      prompt = 'chest'
      action = 'Open the coffer'
    } else if (words) message = words
    else if (looking && !lock && !has('snail'))
      message =
        gap < 4.26 ? 'Stand still to look closer.' : 'Scan the ground between the green door and the ash.'
    else if (bird.visible && range(bird.position) < 5.85 && (!looking || has('snail')))
      message = 'Jump into the parrot’s path.'
    else if (looking && has('snail') && !has('whisper')) message = 'Voices carry from the parish pump.'
    else if (looking && has('snail') && unopened) message = 'Something gleams beneath the washing.'
    else if (looking && has('snail') && !bird.visible) message = 'You have kept all four finds in the close.'
    if (hidden) hud.hide()
    else hud.show(true, stance, frame.filching ? '' : message, action, prompt === 'snail', listen / 1.65)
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
    crouching: () => !!stance,
    sneaking: () => stance === 'sneak',
    active: () => !!stance,
    chime: (rarity) => sound(findTone, rarity),
    dispose,
  }
}
