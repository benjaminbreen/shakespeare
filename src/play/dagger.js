import * as T from 'three'
import { makePerson } from '../players.js'
import { forGame } from '../people.js'
import { contact } from '../inn.js'
import { rng } from '../motion.js'
import { findTone, streetSound } from '../sound.js'
import { vitality } from '../world/vitality.js'
import { attend, blade } from './blade.js'
import { yardDecks, onDeck } from './route.js'

const { abs, sin, cos, atan2, hypot, min, max, PI, sqrt } = Math
const { clamp, smoothstep } = T.MathUtils
const distance = (a, b) => hypot(a.x - b.x, a.z - b.z)
const bearing = (a, b) => atan2(b.x - a.x, b.z - a.z)
const turn = (a, b, step) => a + clamp(atan2(sin(b - a), cos(b - a)), -step, step)
const awning = yardDecks.find((b) => b.name === 'awning')
const rest = 24
const parryWindow = 0.42

// Ned works the width of the entrance. The path bends at the centre, so
// even a watch that favours the desk takes him underneath the awning.
function beat(seed) {
  if (seed == null)
    return {
      speed: 1.22,
      pause: 1.45,
      dir: 1,
      entry: 3.85,
      sight: 4.7,
      hearing: 9,
      attack: 0,
      centre: -10.5,
      left: { x: -4.65, z: -10.5 },
      right: { x: 4.65, z: -10.5 },
    }
  const r = rng(Math.imul(seed ^ 0x87a3, 0x9e3779b1))
  const left = { x: -4.1 - r() * 0.55, z: -9.4 - r() * 2 }
  const right = { x: 4.1 + r() * 0.55, z: -9.4 - r() * 2 }
  return {
    speed: 1.05 + 0.34 * r(),
    pause: 1.29 + 1.39 * r(),
    dir: r() < 0.5 ? -1 : 1,
    entry: 1.1 + 2.8 * r(),
    sight: 4.3 + 0.72 * r(),
    hearing: 8.5 + 1.4 * r(),
    attack: Math.floor(3 * r()),
    centre: -10.66 + r() * 0.32,
    left,
    right,
  }
}

// Clip the line of sight to the awning and to each hanging or wall.
// This also keeps a dagger from reaching through the cloth.
function across(a, b, z, left, right) {
  const t = (z - a.z) / (b.z - a.z)
  if (!(t >= 0 && t <= 1)) return false
  const x = a.x + (b.x - a.x) * t
  return x > left && x < right
}
function screened(a, b) {
  if (across(a, b, -12, 2.2, 4.71)) return true
  if (across(a, b, -9, -8, -5) || across(a, b, -9, 5, 8)) return true
  if (b.y > 1.55) return false
  const side = awning.w / 2
  return (
    across(a, b, awning.z - awning.d / 2, -side, side) || across(a, b, awning.z + awning.d / 2, -side, side)
  )
}

// A short impact followed by inharmonic partials from the two blades.
function ring() {
  const bus = findTone()
  if (!bus) return
  const { ctx, output } = bus,
    at = ctx.currentTime
  for (const [frequency, gain, duration] of [
    [581, 0.065, 0.08],
    [1911, 0.074, 0.27],
    [3224, 0.06, 0.53],
    [5166, 0.022, 0.19],
  ]) {
    const voice = ctx.createOscillator(),
      env = ctx.createGain()
    voice.frequency.value = frequency
    env.gain.setValueAtTime(0.0001, at)
    env.gain.exponentialRampToValueAtTime(gain, at + 0.004)
    env.gain.exponentialRampToValueAtTime(0.0001, at + duration)
    voice.connect(env).connect(output)
    voice.start(at)
    voice.stop(at + duration)
  }
}

// Strike, recovery and movement lock all run on simulation time.
const moves = {
  cut: { duration: 0.46, hit: 0.42, reach: 1.2, step: 0.36, force: 1 },
  thrust: { duration: 0.8, hit: 0.59, reach: 1.52, step: 0.66, force: 2 },
  seize: { duration: 0.85, hit: 0.62, reach: 1.01, step: 0.69, force: 3 },
  parry: { duration: 0.71 },
  riposte: { duration: 0.58, hit: 0.59, reach: 1.52, step: 0.4, force: 3 },
  impact: { duration: 0.43 },
  hurt: { duration: 0.44 },
}

export function duel({ root, will, caught, say }) {
  const man = makePerson(
    'porter',
    754,
    {
      ...forGame('porter', 754),
      name: 'Ned',
      job: 'Watchman',
      outfit: 'jerkin',
      hat: 'flat',
      shoes: 'boots',
      apron: 'none',
      height: 181,
      colors: ['#902d1f', '#38242a', '#532328', '#e7aa54', '#372623'],
    },
    true,
  )
  root.add(man.root)
  man.root.name = 'Ned, watchman at the Magpie'
  const v = man.root.position
  const shadow = contact(root, 1, 0.85)
  const guard = blade(man, true),
    knife = blade(will)
  const last = { x: 0, y: 0, z: 0 }
  let route, turnFrom, turnBy, style, cooldown, attention, inspectTime, distractedUntil
  let t, phase, age, notice, alert, lost, dir, wait, guardPoints, willPoints, attack, windup
  let move, elapsed, queue, traveller, hint, option, meter, stop, spark
  const sparks = new T.InstancedMesh(
    new T.OctahedronGeometry(),
    new T.MeshBasicMaterial({ color: 0xffdb84 }),
    10,
  )
  sparks.frustumCulled = false
  root.add(sparks)

  function change(name) {
    phase = name
    age = 0
  }
  function start(name) {
    move = name
    elapsed = 0
    queue = ''
  }
  function patrol() {
    change('patrol')
    lost = notice = wait = attention = inspectTime = 0
    alert = false
    guardPoints = 3
    willPoints = 2
  }
  function reset(seed) {
    if (traveller) traveller.diving = false
    patrol()
    start('')
    route = beat(seed)
    attack = route.attack
    style = 'wind'
    t = meter = stop = windup = cooldown = distractedUntil = 0
    hint = option = ''
    spark = 1
    sparks.visible = false
    dir = route.dir
    v.set(-dir * route.entry, 0.003, route.centre)
    shadow.position.set(v.x, 0.014, v.z)
    man.root.rotation.y = (dir * PI) / 2
    guard.reset()
    knife.reset()
  }
  reset()

  // Inspect the sound itself, even if Will has already gone elsewhere.
  // The second clatter in quick succession earns only a short glance.
  function investigate(point, cause, duration) {
    change(cause)
    last.x = point.x
    last.z = point.z
    last.y = point.y ?? 0
    attention = duration
    inspectTime = wait = 0
  }
  function distract(point) {
    if (!point || cooldown > 0 || alert || phase === 'down' || move || !(distance(v, point) <= route.hearing))
      return false
    const wary = t < distractedUntil
    investigate(point, 'inspect', wary ? 1.55 : 5.6)
    notice *= 0.25
    cooldown = wary ? 6.5 : 4.6
    distractedUntil = t + 12
    return true
  }

  function clash(p) {
    spark = 0
    sparks.position.lerpVectors(p, v, 0.5).setY(1.29)
    ring()
    stop = 0.056
  }
  function scatter(dt) {
    spark += dt
    sparks.visible = spark < 0.22
    if (!sparks.visible) return
    const r = new T.Object3D()
    for (let i = 0; i < sparks.count; i++) {
      const x = sin(i * 2.4),
        y = cos(i * 3.79) + 0.31,
        z = sin(i * 4.11)
      r.position.set(x, y, z).multiplyScalar(spark * (2 + (i % 2)))
      r.position.y -= 5 * spark * spark
      r.lookAt(0, 0, 0)
      r.scale.set(0.009, 0.009, 0.069).multiplyScalar(1 - spark / 0.22)
      r.updateMatrix()
      sparks.setMatrixAt(i, r.matrix)
    }
    sparks.instanceMatrix.needsUpdate = true
  }
  function alarm(p) {
    if (!alert) change('chase')
    alert = true
    notice = 1
    lost = attention = inspectTime = wait = 0
    last.x = p.x
    last.z = p.z
  }
  function see(g, state, dt) {
    const { p, moving, walker: s } = g
    const d = distance(v, p)
    const forward = cos(bearing(v, p) - man.root.rotation.y)
    const cover = state.hidden || p.y > 1.68 || screened(v, p)
    const heard =
      !state.quiet &&
      !s.motion.air &&
      ((d < (moving > 3 ? 5.8 : 2.9) && moving > 0.55) || (s.motion.land > 0.15 && d < 5.2))
    const inspecting = phase === 'inspect'
    const seen = d < (state.quiet ? route.sight : 6.1) && (forward > (inspecting ? 0.77 : 0.47) || d < 0.68)
    const searching = alert && !cover && d < 6.5 && p.z < -6.1
    if (!cover && (searching || seen || heard)) {
      notice = min(1, notice + dt * (d < 0.68 ? 2.9 : state.quiet ? 0.81 : moving > 3 ? 2.25 : 1.43))
      if (notice >= 1) alarm(p)
      else if (notice > 0.37 && !inspecting) {
        if (phase === 'patrol') investigate(p, 'search', 2.6)
        last.x = p.x
        last.z = p.z
      }
    } else if (alert) {
      lost += dt
      if (lost > 2.5) {
        patrol()
        investigate(last, 'search', 2.7)
      }
    } else notice = max(0, notice - dt * 0.93)
  }
  function chance(g, state) {
    const p = g.p,
      d = distance(v, p),
      m = g.walker.motion
    if (state.hidden || m.grip || m.climb || phase === 'down' || phase === 'caught') return ''
    const perched = onDeck(awning, p.x, p.z) && p.y >= awning.top - 0.06
    if ((perched || m.air) && p.y > 0.45 && d < 3.85 && !screened(v, p)) return 'dive'
    if (m.air || m.squat || p.y > 0.2 || screened(v, p)) return ''
    const behind = cos(bearing(v, p) - man.root.rotation.y) < -0.12
    if (state.quiet && behind && !alert && d < 1.55) return 'seize'
    return d < 2.16 ? 'cut' : ''
  }
  function key(code, g, state) {
    if (!['KeyQ', 'KeyX', 'KeyC'].includes(code)) return false
    if (move) {
      if (moves[move] && moves[move].duration - elapsed < 0.16) queue = code
      return true
    }
    const choice = chance(g, state)
    if (!choice) return false
    const s = g.walker
    traveller = s
    if (choice === 'dive' && code !== 'KeyQ') return false
    vitality.fight()
    s.motion.queue = s.motion.skid = 0
    s.vx = s.vz = 0
    if (choice === 'dive') {
      s.diving = true
      const steppingOff = onDeck(awning, g.p.x, g.p.z) && s.y < awning.top + 0.3
      const vy = steppingOff ? 2.97 : min(s.motion.vy, 1.65)
      Object.assign(s.motion, { air: true, vy, leap: 'launch', hang: 0, grace: 0, land: 0 })
      start('dive')
      steer(g)
    } else if (code === 'KeyQ' && choice === 'seize') start('seize')
    else {
      alarm(g.p)
      start(code === 'KeyX' ? 'thrust' : code === 'KeyC' ? 'parry' : 'cut')
    }
    return true
  }
  // Gravity and collision stay in the normal controller. Integrate its
  // drag over the remaining fall so the feet aim just short of the guard.
  function steer(g) {
    const { p, walker: s } = g
    const vy = s.motion.vy
    const time = (vy + sqrt(vy * vy + 35.6 * max(0, s.y))) / 17.8
    const speed = clamp(((distance(p, v) - 0.83) * 1.7) / max(0.08, 1 - Math.exp(-1.7 * time)), 0, 7.6)
    const a = bearing(p, v)
    s.vx = speed * sin(a)
    s.vz = speed * cos(a)
  }
  function hit(p, strength) {
    alarm(p)
    guardPoints = max(0, guardPoints - strength)
    streetSound('bump', 0.94, 0)
    stop = 0.047
    change(guardPoints ? 'hurt' : 'down')
    if (!guardPoints) {
      alert = false
      notice = 0
      say('He yields. You have a little time.')
    }
  }
  function player(g, state, dt) {
    const { p, walker: s } = g
    if (!move) return
    if (move === 'dive') {
      if (s.motion.air && !s.motion.grip) return steer(g)
      s.diving = false
      s.vx = s.vz = 0
      if (s.motion.grip || s.y > 0.25) return start('')
      start('impact')
      if (distance(v, p) < 1.64 && !screened(v, p)) hit(p, 3)
      else alarm(p)
      return
    }
    const { duration, hit: at, reach, step, force } = moves[move]
    const from = elapsed / duration
    elapsed += dt
    const q = elapsed / duration
    // Carry the leading foot into range. A lunge covers more ground than
    // a quick cut. A wall still stops it, and the strike can miss.
    if (from < at) {
      const travel = step * (smoothstep(q, 0, at) - smoothstep(from, 0, at))
      const take = min(distance(v, p) - reach * 0.79, travel)
      if (take > 0) {
        const a = bearing(p, v)
        const x = p.x + take * sin(a),
          z = p.z + take * cos(a)
        if (!g.place || g.place.free(x, z, 0.282, s.y)) {
          p.x = s.x = x
          p.z = s.z = z
          if (g.avatarShade) g.avatarShade.position.set(x, g.avatarShade.position.y, z)
        }
      }
    }
    if (from < at - 0.18 && q >= at - 0.18) streetSound('swish', move === 'seize' ? 0.26 : 0.71, 0)
    if (from < at && q >= at && phase !== 'down' && distance(v, p) <= reach && !screened(v, p)) {
      if (phase === 'wind' && move === 'cut') clash(p)
      else hit(p, force)
    }
    if (q >= 1) {
      const next = queue
      start('')
      if (next) key(next, g, state)
    }
  }
  function strike(g, state) {
    const { p } = g
    // Match the glint even on a slow frame that advances beyond impact.
    const atContact = elapsed - max(0, age - windup)
    change('recover')
    if (
      state.hidden ||
      g.walker.motion.grip ||
      distance(v, p) > 1.68 ||
      p.y > 1.08 ||
      cos(bearing(v, p) - man.root.rotation.y) < 0.41 ||
      screened(v, p)
    )
      return
    if (move === 'parry' && atContact <= parryWindow + 1e-6) {
      clash(p)
      change('hurt')
      start('riposte')
      return
    }
    streetSound('bump', 1, 0)
    if (move === 'dive') g.walker.diving = false
    // The watch still puts Will out after two hits. The wound travels
    // with him even after the watch resumes its rounds.
    vitality.hurt(2, 'dagger')
    start('hurt')
    stop = 0.064
    if (--willPoints <= 0) change('caught')
  }

  function pace(x, z, speed, dt) {
    const step = min(1, (dt * speed) / max(0.001, hypot(x - v.x, z - v.z)))
    const nx = clamp(v.x + step * (x - v.x), -4.65, 4.65)
    const nz = clamp(v.z + step * (z - v.z), -12.84, -8.5)
    // Round the free end of the arras instead of walking through it.
    v.x = v.z < -11.62 ? min(1.86, nx) : nx
    v.z = v.x > 1.86 ? max(-11.62, nz) : nz
  }
  function patrolStep(dt) {
    if (wait > 0) {
      wait = max(0, wait - dt)
      const yaw = turnFrom + turnBy * (1 - smoothstep(wait, 0.2, 0.93))
      man.root.rotation.y = turn(man.root.rotation.y, yaw, dt * 5.6)
      return
    }
    const { x, z } = dir === 1 ? route.right : route.left
    const centre = v.x * dir < -0.02
    const goalX = centre ? 0 : x
    const goalZ = centre ? route.centre : z
    const a = atan2(goalX - v.x, goalZ - v.z)
    man.root.rotation.y = turn(man.root.rotation.y, a, 5 * dt)
    pace(goalX, goalZ, route.speed * max(0, cos(man.root.rotation.y - a)), dt)
    if (abs(v.x - x) < 0.01 && abs(v.z - z) < 0.01) {
      wait = route.pause
      turnFrom = man.root.rotation.y
      turnBy = -dir * PI
      dir *= -1
    }
  }
  function investigateStep(dt) {
    const stone = phase === 'inspect'
    const aim = bearing(v, last)
    // A slight turn of the shoulder puts the right hand over the pebble.
    const scan = stone
      ? 0.29 * smoothstep(inspectTime, 0.14, 0.65) * (1 - smoothstep(inspectTime, 1, 1.7))
      : sin(age * 4.46) * 0.76 * smoothstep(age, 0.8, 1.7)
    man.root.rotation.y = turn(man.root.rotation.y, aim + scan, dt * (age < 0.15 ? 0.7 : 5.4))
    // Walk most of the way, then crane over the sound at arm's length.
    // A clatter across the yard can lure him only as far as the doorway.
    const d = distance(v, last)
    if (d > 0.77 && age > 0.37 && attention - age > 0.4) {
      const speed = min(stone ? 1.67 : 1.27, (d - 0.74) * 4.6)
      pace(last.x, last.z, speed * max(0, cos(man.root.rotation.y - aim)), dt)
    }
    if (stone && d < 0.94 && last.y < 0.3) inspectTime += dt
    if (age > attention) {
      if (abs(v.x) > 1.5) dir = v.x > 0 ? -1 : 1
      change('patrol')
      attention = inspectTime = 0
    }
  }
  function watch(g, state, dt) {
    const { p } = g
    age += dt
    if (phase === 'caught') {
      if (age >= 0.55) {
        reset()
        caught()
      }
      return
    }
    if (phase === 'down') {
      if (age > rest) patrol()
      return
    }
    if (move === 'seize') return
    see(g, state, dt)
    if (!alert) {
      if (p.y < 1.45 && distance(v, p) < 0.78 && !state.hidden && !screened(v, p)) {
        man.root.rotation.y = turn(man.root.rotation.y, bearing(v, p), dt * 7)
        return
      }
      if (attention) return investigateStep(dt)
      return patrolStep(dt)
    }
    const d = distance(v, last)
    // Commit to a line as the hand comes forward. A well-timed sidestep
    // can leave the dagger cutting empty air.
    if (phase !== 'wind' || age < windup - 0.26)
      man.root.rotation.y = turn(man.root.rotation.y, bearing(v, last), dt * 9)
    if (phase === 'wind') {
      if (age >= windup - 0.19 && age - dt < windup - 0.19) streetSound('swish', 0.73, 0)
      if (age > windup - 0.16 && d > 1) {
        const a = man.root.rotation.y
        pace(v.x + sin(a), v.z + cos(a), 2.1, dt)
      }
      if (age >= windup) strike(g, state)
    } else if (phase === 'chase') {
      if (d > 1.28) pace(last.x, last.z, 2.48, dt)
      if (d < 1.52 && age > 0.23 && !lost) {
        vitality.fight()
        const i = attack++ % 3
        windup = [0.94, 0.76, 1.07][i]
        style = ['wind', 'lunge', 'high'][i]
        change('wind')
      }
    } else if (age > (phase === 'recover' ? 0.81 : 0.54)) change('chase')
  }

  function cue(g, state) {
    const choice = chance(g, state)
    option = choice
    meter = 0
    if (phase === 'caught') return 'Caught!'
    if (phase === 'down') {
      meter = 1 - age / rest
      return 'Watchman down · ' + Math.ceil(rest - age) + ' s'
    }
    if (move === 'riposte') return 'Parry · Riposte!'
    if (move === 'dive') return 'Drop strike'
    if (move === 'seize') return 'Silent disarm'
    if (state.hidden) return ''
    if (choice === 'dive') return 'Q · Drop strike'
    if (choice === 'seize') return 'Q · Silent disarm'
    if (!g.walker.motion.air && g.p.y >= 2.1 && onDeck(awning, g.p.x, g.p.z))
      return 'Wait for him to pass below'
    if (phase === 'wind') {
      meter = age / windup
      if (windup - age < parryWindow) return 'C · Parry now!'
      return style === 'high'
        ? 'He raises the blade…'
        : style === 'lunge'
          ? 'He draws back to lunge…'
          : 'Watch his blade…'
    }
    if (alert) {
      if (lost) return 'Out of sight · Keep low'
      if (move === 'hurt') return 'One more hit and you’re caught'
      meter = guardPoints / 3
      if (phase === 'recover') return 'He’s open · X to lunge'
      return 'Will ' + willPoints + ' · Watch ' + guardPoints + '   Q Cut   X Lunge   C Parry'
    }
    meter = notice
    if (notice > 0.02) return 'He’s looking · Break his line of sight'
    if (choice === 'cut') return distance(v, g.p) > 1.55 ? 'X Lunge' : 'Q Cut   X Lunge   C Parry'
    if (phase === 'inspect') {
      meter = max(0, 1 - age / attention)
      return attention - age < 1 ? 'He’s about to turn' : age < 0.5 ? 'He heard it' : 'Distracted · Slip by'
    }
    if (phase === 'search') return 'He’s searching · Stay low'
    if (state.quiet && distance(v, g.p) < 5 && !screened(v, g.p))
      return wait > 0 ? 'He’s turning' : 'Slip behind him'
    return ''
  }
  function update(dt, g, state) {
    const { p, walker: s } = g
    traveller = s
    const x = v.x,
      z = v.z
    scatter(dt)
    const tick = max(0, dt - stop)
    stop = max(0, stop - dt)
    t += tick
    cooldown = max(0, cooldown - tick)
    if (tick) {
      player(g, state, tick)
      watch(g, state, tick)
    }
    const speed = hypot(x - v.x, z - v.z) / max(0.001, tick)
    shadow.position.set(v.x, 0.014, v.z)
    const inspecting = phase === 'inspect'
    const interest = attention && !alert ? smoothstep(attention - age, 0, 0.39) : 0
    const glimpse = smoothstep(wait, 0.26, 0.78) * (1 - smoothstep(wait, 0.93, 1.25))
    const eyes = interest
      ? {
          yaw: turn(0, bearing(v, last) - man.root.rotation.y, 1.21) * interest,
          pitch: inspecting ? -0.56 * interest : 0,
        }
      : !alert && notice
        ? { yaw: turn(0, bearing(v, p) - man.root.rotation.y, notice * 0.76) }
        : glimpse
          ? { yaw: dir * 1.24 * glimpse }
          : null
    const foot = man.update(t, tick, speed, 'idle', undefined, {
      reacting: phase === 'hurt',
      brow: alert ? 0.7 : max(0.78 * interest, notice),
      blink: phase === 'hurt' && age < 0.12 ? 1 : 0,
      look: eyes,
      jaw: phase === 'wind' ? 0.45 : interest * 0.31 * (1 - smoothstep(age, 0.22, 0.54)),
    })
    if (interest) {
      const ear = inspecting ? smoothstep(age, 0, 0.28) * (1 - smoothstep(age, 0.39, 0.86)) * interest : 0
      const shade = inspecting ? 0 : smoothstep(age, 0.14, 0.58) * interest
      const palm = inspecting ? smoothstep(inspectTime, 0.25, 0.74) * interest : 0
      const stoop = palm * (1 - smoothstep(inspectTime, 0.94, 1.57))
      attend(man, ear, shade, stoop, palm)
    }
    if (foot && distance(v, p) < 7) streetSound('step', 0.72, 0, { x: v.x, z: v.z, speed })
    const action =
      phase === 'wind'
        ? style
        : phase === 'recover' && style === 'lunge'
          ? 'retract'
          : phase === 'recover' && style === 'high'
            ? 'follow'
            : phase
    const q =
      phase === 'down'
        ? min(age, rest - age) / 0.54
        : age / (phase === 'wind' ? windup : phase === 'recover' ? 0.81 : 0.54)
    const flash = phase === 'wind' && windup - age < parryWindow ? 1 + 0.32 * sin(t * 32) : 0
    guard.update(tick, alert || phase === 'down', action, q, speed, flash)
    const ready = alert && !lost && !s.motion.air && !s.motion.grip && distance(v, p) < 2.5 && g.moving < 0.87
    if (move || ready) {
      s.angle = turn(s.angle, bearing(p, v), tick * (move ? 24 : 9))
      will.root.rotation.y = s.angle
    }
    if (!move && (s.motion.grip || s.motion.air)) knife.reset()
    else knife.update(tick, move || ready, move, elapsed / (moves[move]?.duration || 1), g.moving)
    hint = cue(g, state)
  }
  return {
    key,
    update,
    reset,
    distract,
    get distracted() {
      return phase === 'inspect'
    },
    get notice() {
      return notice
    },
    free: (x, z, r) => phase === 'down' || hypot(x - v.x, z - v.z) > r + 0.27,
    get hint() {
      return hint
    },
    get option() {
      return option
    },
    get down() {
      return phase === 'down'
    },
    get actor() {
      return man
    },
    get meter() {
      return meter
    },
    get danger() {
      return alert
    },
    get locked() {
      return !!move || phase === 'caught'
    },
    debug: () => ({
      x: v.x,
      z: v.z,
      yaw: man.root.rotation.y,
      phase,
      age,
      windup,
      style,
      attention: max(0, attention - age),
      cooldown,
      wait,
      notice,
      alert,
      move,
      guardPoints,
      willPoints,
      hint,
      meter,
      option,
    }),
    dispose() {
      reset()
      knife.dispose()
      guard.dispose()
      man.root.traverse((o) => o.skeleton?.dispose())
      // The district owns all remaining geometry and materials.
    },
  }
}
