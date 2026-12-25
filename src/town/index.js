// The one way people are run and drawn in every place in the game. A
// place calls `town` with plain data and gets back the object the game
// talks to (src/game/player.js, travel.js, hooks.js). src/town/README.md
// describes what goes in and what comes out.
import * as T from 'three'
import { jolt } from '../world/knock.js'
import { performer, performerSteps, pose } from '../lab/performance.js'
import { DT, delta, clamp } from '../lab/encounter.js'
import { agility, actionPose } from '../play/agility.js'
import { swimming } from '../play/swimming.js'
import { water } from '../south/plan.js'
import { streetProps } from '../play/props.js'
import { castGuide } from '../play/aim.js'
import { scuffs } from '../play/scuffs.js'
import { drips } from '../play/drips.js'
import { soak, soaked } from '../players/wet.js'
import { blocked } from '../places/place.js'
import { limitsFor } from '../world/limits.js'
import { goods as tools } from '../play/street-tools.js'
import { objectMemory } from '../things/memory.js'
import { streetSound, footfall } from '../sound.js'
import { S } from '../settings.js'
import { conversation } from './attention.js'
import { population } from './population.js'
import { streetProfile } from './folk.js'
import { distance } from './road.js'
import { travellers, greetTraveller, approachTraveller, departTraveller, recall } from './journeys.js'
import { hang } from '../players/satchel.js'
import { distant, leaveOut } from './distant.js'
import { throng, span } from './crowd/throng.js'
import { measure } from '../players/measure.js'
import { dropField, HAND, AID, WARE, BOOKS, LOAD } from './drops.js'
export { population } from './population.js'
const { sin, cos, hypot, min, max, atan2 } = Math

export function town(spec) {
  const {
    root,
    actor,
    shadow,
    ui,
    ground = {},
    entries,
    site,
    goods = site ? tools(site) : [],
    climb = {},
    trade,
    card,
    talk,
    scene = {},
    detail = 6.5,
    full = 6,
  } = spec
  const heightAt = ground.height || (() => 0),
    roomAt = ground.room || (() => null)
  const crowd = new T.Group(),
    things = new T.Group()
  root.add(crowd, things)
  let acc = 0,
    focus = null,
    uiTime = 0
  // The steps come sixty to the second and the screen draws when it draws:
  // twice to a step on a fast screen, three times to two steps when the
  // machine is busy. Will, and the camera that follows him, would then
  // stand still on one frame and go double on the next. So between steps
  // he is drawn part of the way back along his last step. `lead` is the
  // furthest into a step that recent frames have fallen: a frame that far
  // along draws him where the step left him, and the others a little
  // behind. At a steady sixty frames every frame falls at the same point,
  // so nothing is moved at all.
  const drawn = { from: new T.Vector3(), to: new T.Vector3(), at: new T.Vector3(), x: 0, z: 0, lead: 0, live: false, moved: false }
  // Put him back where the last step left him. If something else has set
  // him down since, that stands and the last step is forgotten.
  function settle() {
    if (!drawn.moved) return
    drawn.moved = false
    const p = actor.root.position
    if (!p.equals(drawn.at)) return void (drawn.live = false)
    p.copy(drawn.to)
    shadow.position.x -= drawn.x
    shadow.position.z -= drawn.z
  }
  function between(dt) {
    const along = acc / DT
    drawn.lead = max(along, drawn.lead - 0.5 * dt)
    const back = drawn.lead - along
    // A longer way than a step is a move to somewhere else.
    if (!drawn.live || back < 0.001 || drawn.from.distanceToSquared(drawn.to) > 0.25) return
    const p = actor.root.position
    drawn.x = (drawn.from.x - drawn.to.x) * back
    drawn.z = (drawn.from.z - drawn.to.z) * back
    p.x += drawn.x
    p.y += (drawn.from.y - drawn.to.y) * back
    p.z += drawn.z
    shadow.position.x += drawn.x
    shadow.position.z += drawn.z
    drawn.at.copy(p)
    drawn.moved = true
  }
  let drops = null
  const world = population({
    ...spec, effect, visitors: travellers(site?.id),
    mind: (s, plan) => drops?.mind(s, plan),
    // Only someone right beside a commotion jumps enough to lose hold.
    startled(s, at) {
      const dx = s.x - at.x, dz = s.z - at.z, d = hypot(dx, dz)
      if (d > 0.05 && d < 1.5) drops?.jolt(s, dx / d, dz / d, 0.8, 1.6, 'thing')
    },
    hit(sim, e) {
      const s = sim.people[e.source]
      if (s.react) drops?.jolt(s, s.react.nx, s.react.nz, e.force, e.incoming, 'will')
      if (s.journey) recall()
      // He ran into them hard enough to knock them down.
      if (e.force > 0.8 && will.speed > 3.6) world.deed?.({ what: 'blow', who: s })
      spec.hit?.(sim, e)
    },
  })
  const morning = world.road
  let restored = false,
    failed = false
  if (spec.saved) {
    try {
      world.restore(spec.saved)
      restored = true
    } catch {
      failed = true
    }
  }
  const { sim, folk, will, passing, guests } = world
  // Figure 0 is Will's own, made by the game. The rest are made when a
  // person comes near and released when they go far.
  const figures = [{ actor, shadow, soles: [{}, {}], body: {} }]
  const attend = conversation(world, figures, spec.household)
  const trail = scuffs(things)
  const limits = site?.cargoBounds ?? (site ? limitsFor(site.id) : sim.limits)
  site?.stock?.(site, morning, limits, goods, folk)
  const props = streetProps(things, world, actor, ui, effect, entries, goods, {
    root: site?.root ?? root, bounds: limits, beyond: site?.open, ground: ground.floor ?? ground.height,
    memory: site && objectMemory(site.id, spec.seed),
    seed: spec.seed, placeId: site?.id, inventoryInSnapshot: spec.inventoryInSnapshot,
    startled: (s, nx, nz, force, tool) => drops?.jolt(s, nx, nz, force, 4 * force, tool ? 'will' : 'thing'),
  })
  const aim = castGuide(things, world, actor, ui, props.onGround)
  // Will keeps to the place's own ground where it gives one, as a person
  // of a later zone keeps to zone.open (src/lab/encounter.js).
  if (ground.free) will.zone = { id: 'footing', open: (x, z, r) => ground.free(x, z, r, will.y) }
  // The address register owns vertical travel. People, impacts and
  // wares in the street below keep their original ground.
  if (entries) Object.defineProperty(will, 'storey', { get: () => entries.upper })
  const indoors = ground.indoors || ((x, z) => !!roomAt(x, z) || !!ground.covered?.(x, z))
  const moves = agility(will, climb, effect, () => indoors(will.x, will.z))
  moves.setCourse({
    ...climb.course,
    scale: actor.height,
    heading: ui.heading,
    clear: climb.course?.clear || ((x, z) => !blocked(world.layout, x, z, 0.31, Infinity)),
  })
  // Everyone not near enough to Will for a figure of their own is drawn
  // together: the town's people, its guests (population.js) and the crowd
  // that fills the street (crowd/throng.js), if the place has one. Within
  // `detail` metres of him the nearest `full` people have their own.
  const guestRoom = 48 + span.guests
  let filled = null
  const farPeople = distant(crowd, folk.length + passing.length + guestRoom + span.most + 40, heightAt)
  const view = { x: 0, y: 0, z: 0, dx: 0, dz: 0, known: false }
  // `within` is that distance as it stands, and `s.close` says who has a
  // figure of their own on show.
  let within = detail
  // Faces near enough to read are built at the same detail as Will's.
  const fineFaces = S.figures.streetFaces === 'fine' && S.picture.quality !== 'light'
  // A figure takes about twenty milliseconds to build, more than a frame.
  // So a walker coming into range is built in steps of a millisecond or
  // two, a few in each step of the street (`townsfolk`), one figure at a
  // time: `making`. A figure that goes out of range is kept for a while in
  // case the same person comes back: `parked`, ten at most.
  const parked = new Map()
  let making = null
  // In a full street there is always someone coming into range. Unless they
  // are close by, there is a pause between one figure and the next.
  let rested = 0
  // An imported Character Lab outfit stays intact on the record. On
  // duty it yields the hands to the job's tools.
  const begin = (s) => performerSteps(crowd, streetProfile(s.d, s.job, s.carry), s.carry, fineFaces)
  function built(f, s) {
    f.task = trade?.(f.actor, s) || null
    tuck(f)
    return (figures[s.index] = f)
  }
  // A figure not on show is taken out of the scene, where every bone of
  // it would be placed again each frame.
  function tuck(f) {
    f.hide()
    f.actor.root.removeFromParent()
    f.body = {}
  }
  // This person's figure, now: the one put by, the one being made brought
  // to its end, or a new one made in one go.
  function fetchActor(s) {
    if (figures[s.index]) return figures[s.index]
    const kept = parked.get(s.index)
    if (kept) {
      parked.delete(s.index)
      return (figures[s.index] = kept)
    }
    let steps
    if (making?.s === s) {
      steps = making.steps
      making = null
    } else steps = begin(s)
    for (;;) {
      const step = steps.next()
      if (step.done) return built(step.value, s)
    }
  }
  function discard(f) {
    f.task?.dispose()
    f.dispose()
  }
  // Out of range: the figure is put by, and the oldest put by is let go.
  function park(s) {
    const f = figures[s.index]
    if (!f) return
    scene.released?.(s, f)
    tuck(f)
    figures[s.index] = null
    s.close = false
    s.feet = null
    parked.set(s.index, f)
    if (parked.size > 10) {
      const [oldest, old] = parked.entries().next().value
      parked.delete(oldest)
      discard(old)
    }
  }
  function release(s) {
    s.close = false
    if (making?.s === s) making = null
    const kept = parked.get(s.index)
    if (kept) {
      parked.delete(s.index)
      discard(kept)
    }
    const f = figures[s.index]
    if (!f) return
    scene.released?.(s, f)
    f.task?.dispose()
    f.dispose()
    figures[s.index] = null
    s.feet = null
  }
  const visibleFolk = () => [...folk, ...passing, ...guests].filter((s) => !s.away)
  let onStreet = visibleFolk()
  const ranks = []
  // One person the place wants drawn in full from farther off, because of
  // something they carry (`favour`).
  let favoured = null
  // And the one Will is looking at closely, whoever else is about.
  let watched = null
  const kept = (s) => s === favoured || s === watched
  const favouredAt = 21
  function crowdChanged() {
    onStreet = visibleFolk()
  }
  function roadCompany(leaving = false) {
    let change = false
    for (const s of passing) {
      const present = !s.away
      if (!leaving && approachTraveller(site.id, s, world)) {
        if (!present) change = true
      } else if (present) {
        departTraveller(site.id, s)
        release(s)
        change = true
      }
    }
    if (change) crowdChanged()
  }
  const greet = (s) => {
    // Someone who holds a deed against him does not stop to talk, unless
    // the place has business between them.
    if (!scene.offer?.(s) && world.snub?.(s)) return
    return s.own?.talk ? s.own.talk(s) : s.journey ? greetTraveller(world, s) : talk(s)
  }
  // A guest comes into the place (src/town/population.js `admit`) or goes.
  function admit(row, zone) {
    const s = world.admit(row, zone)
    if (figures[s.index]) release(s)
    crowdChanged()
    return s
  }
  function dismiss(s) {
    if (!s?.guest || s.gone) return
    if (focus === s) focus = null
    release(s)
    farPeople.forget(s)
    world.dismiss(s)
    crowdChanged()
  }
  // Aboard the wherry the root's local position is a seat, not a point
  // on the shore. Both banks keep simulating their own street sounds.
  const listenerPosition = new T.Vector3()
  function effect(name, s, volume = 1) {
    // Will runs into something, or comes down hard: the view feels it.
    if (s === will && name === 'thud') jolt(0.55 * volume)
    if (s === will && name === 'land') jolt(0.6 * ((will.motion.impact || 0) - 0.4))
    if ((name === 'launch' || name === 'scuff' || name === 'land') && !roomAt(s.x, s.z)) trail.strike(name, s)
    if (name === 'launch' || name === 'land' || name === 'scuff' || name === 'rung') {
      footfall(name, s)
    } else {
      const p = will.away ? actor.root.getWorldPosition(listenerPosition) : actor.root.position
      const d = distance(s, p)
      const x = s.x - p.x,
        z = s.z - p.z
      const yaw = ui.heading()
      if (d < 17)
        streetSound(name, volume / (1 + 0.188 * d), clamp((x * cos(yaw) + z * sin(yaw)) * 0.22, -0.89, 0.89), s)
    }
    spec.effect?.(name, s)
  }
  // The floor under a point: the place's own floor, or a room's floor,
  // or the ground.
  const floorAt = (x, z, lift) => {
    if (ground.floor) return ground.floor(x, z)
    const room = roomAt(x, z)
    return room?.street ? room.baseY + room.floor : (room ? lift : 0.001) + heightAt(x, z)
  }
  const trickle = drips(things, (x, z) => will.storey?.heightAt(x, z) ?? floorAt(x, z, 0.016))
  const river = site?.swimmable && swimming(will, site, floorAt, actor.height, effect, props.warp)
  drops = dropField({
    group: things, world, effect, water, paved: site?.id === 'city',
    ground: (x, z) => floorAt(x, z, 0.001),
    free: (x, z, r) => (!ground.free || ground.free(x, z, r, 0)) && world.road.clear({ x, z }, r),
    swimmable: site?.swimmable && ((x, z) => site.swimmable(x, z)),
    seen(x, z) {
      if (!view.known) return false
      const dx = x - view.x, dz = z - view.z, d = hypot(dx, dz)
      return d < 26 && dx * view.dx + dz * view.dz > 0.4 * d
    },
    figureOf: (s) => figures[s.index]?.actor,
    stackOf: (s) => figures[s.index]?.books,
  })
  props.handle(drops.hand)
  function releaseAttention() {
    figures[0].nextLook = 0
    figures[0].partner = null
    actor.attention = null
  }
  function warp(x, z, a) {
    props.warp()
    drops.clear()
    moves.reset()
    world.warp(x, z, a)
    figures[0].body = {}
    releaseAttention()
    actor.root.position.set(x, will.storey?.y ?? floorAt(x, z, 0.036), z)
    scene.warped?.()
    acc = 0
    drawn.live = drawn.moved = false
    drawn.lead = 0
  }
  // Will walks in from another walk mid-stride. His feet come with him,
  // turned into this walk's numbers: `move(x, z)` gives a point, `spin(x,
  // z)` a velocity, and `turn` is added to every heading.
  function stride(body, move, spin, turn) {
    const feet = body?.feet
    if (feet) {
      ;[feet.x, feet.z] = move(feet.x, feet.z)
      if (feet.yaw !== undefined) feet.yaw += turn
      if (feet.vx !== undefined) [feet.vx, feet.vz] = spin(feet.vx, feet.vz)
      for (const a of feet.legs) {
        ;[a.x, a.z] = move(a.x, a.z)
        a.yaw += turn
        if (a.goalX !== undefined) [a.goalX, a.goalZ] = move(a.goalX, a.goalZ)
        if (a.goalYaw !== undefined) a.goalYaw += turn
      }
    }
    figures[0].body = body || {}
  }
  // A change of hour: some go home, the rest are moved clear of the
  // day's layout. Returns the solid boxes for the hour.
  function day(period) {
    if (world.period !== period) {
      world.day(period)
      drops.clear()
      props.impacts.layout()
      crowdChanged()
      for (const s of folk) {
        if (s.away) release(s)
        else if (figures[s.index]) figures[s.index].body = {}
      }
    }
    return world.layout
  }
  // Tilt a shadow into the plane of the ground under it, keeping its turn.
  // On level ground the tilt is zero and the shadow lies as it always has.
  function lie(shadow, s) {
    const gx = (heightAt(s.x + 0.3, s.z) - heightAt(s.x - 0.3, s.z)) / 0.6,
      gz = (heightAt(s.x, s.z + 0.3) - heightAt(s.x, s.z - 0.3)) / 0.6
    const n = Math.sqrt(1 + gx * gx + gz * gz),
      ax = Math.asin(-gz / n)
    shadow.rotation.set(ax, s.angle, Math.asin(clamp(gx / (n * Math.cos(ax)), -1, 1)), 'ZXY')
  }
  // Pose a figure from its person: feet, body, trade, height and shadow.
  function dress(f, s, act, clock, elapsed, level = 1) {
    if (s.index && !f.actor.root.parent) crowd.add(f.actor.root)
    let phase = clock - (s.since || 0)
    // What Will is watching them do, if anything (src/ideas/stages/people.js).
    const deed = s.act?.f === f ? s.act : null
    s.face = deed?.face || f.task?.face(clock, act, phase)
    // Each shoe is set on the ground under it, so feet meet a slope.
    f.body.ground = s.storey?.heightAt ?? heightAt
    if (s.index && (f.actor.sheltered == null || clock >= f.checkRoof || clock < f.checkRoof - 0.5)) {
      f.actor.sheltered = indoors(s.x, s.z)
      f.checkRoof = clock + 0.25 + (s.index % 7) * 0.03
    }
    if (deed?.face) f.actor.attention = f.partner = null
    else attend(f, s, clock, elapsed, focus ? figures[focus.index]?.actor : spec.household?.speaker)
    const mask = (s.dropped?.mask || 0) | (deed?.empties || 0)
    if (mask !== (f.bare || 0)) bare(f, mask)
    const madeStep = pose(f, s)
    if (f.task) {
      f.task.setLoaded(s.loaded && !(mask & WARE), !!(mask & WARE))
      const age = s.react ? (s.clock - s.react.time) * s.react.rate : 9
      f.task.pose(
        clock,
        elapsed,
        s.speed,
        act,
        phase,
        level * clamp((age - 0.76) * 1.59) * (1 - s.prep) * (1 - (deed?.w || 0)),
        s.index % 2 ? 1 : -1,
        f.body.feet,
      )
    }
    deed?.pose(s, clock, elapsed)
    if (s.dropped) drops.stoop(f, s)
    if (s.motion?.swim && !s.motion.swim.exit) {
      // The same coordinates can carry a pedestrian on the bridge above.
      f.actor.root.position.y = water
      f.shadow.visible = false
      s.feet = undefined
      return
    }
    const y = s.storey?.y ?? floorAt(s.x, s.z, 0.016)
    f.actor.root.position.y = y
    f.shadow.position.y = y + 0.007
    if (s.storey) f.shadow.rotation.set(0, s.angle, 0)
    else lie(f.shadow, s)
    if (madeStep && !s.index) {
      if (actor.wet?.shoes) {
        trickle.print(f.body.feet.legs.find((leg) => leg.side === madeStep), actor.wet)
        if (actor.wet.run > 0.05) effect('squelch', s, 0.2 + 0.5 * actor.wet.run)
      }
      footfall(
        'step',
        s,
        madeStep,
        f.body.feet.legs.find((leg) => leg.side === madeStep),
      )
    }
    if (madeStep && s.index && s.speed > 0.22 && distance(s, will) < 4.29) effect('step', s)
    s.feet = f.body.feet
  }
  // Will's bag swings from wherever the whole of his pose has put him.
  let slap = 0
  function satchel(dt) {
    const m = will.motion, swims = m?.swim && !m.air
    const held = actor.bagHeld || 0
    actor.bagHeld = 0
    const bag = hang(actor, dt, {
      // Off the edge of a quay the shadow stays on the stones above him.
      ground: swims ? undefined : min(shadow.position.y, actor.root.position.y),
      fall: m?.air ? 17.8 : 0,
      water: swims ? water : null,
      hand: max(held, 0.8 * (figures[0].body.pick || 0)),
    })
    // It is heard when it comes back to his hip from clear of it: at a run,
    // or after a jump, and hardly ever at a walk.
    if (bag?.knock > 0.55 && slap > 0.09) effect('satchel', will, min(1, (bag.knock - 0.4) / 1.1))
    slap = bag?.knock > 0.05 ? 0 : slap + dt
  }
  // The river and the rain in his clothes, and what falls from them.
  function drench(dt, raining) {
    const m = will.motion, swims = !!m?.swim && !m.air && !m.swim.exit
    if (!actor.wet && !swims && !raining) return trickle.step(dt, actor, will, null)
    const roof = indoors(will.x, will.z), rain = raining && !roof ? 1 : 0
    const w = soak(actor, dt, { swims, rain, speed: will.speed, warmth: roof ? 0.6 : 0 })
    // A number for each soaking, so that people remark on it once.
    if (soaked(actor)) will.soaked ||= sim.clock + 1
    else will.soaked = 0
    const { shake = 0, wring = 0 } = figures[0].body
    if (wring > 0.5 && Math.random() < 3 * dt) effect('wring', will, 0.5)
    trickle.step(dt, actor, will, w, { shake, wring, rain })
  }
  // Empty the hands that have let something fall, or fill them again. What
  // a figure holds is sewn to a bone of its own, and the arm is posed by
  // what the bone holds (players.js `carryArm`).
  function bare(f, mask) {
    f.bare = mask
    const a = f.actor
    a.kept ??= { ...a.holds }
    const gone = (bit, side, ...names) => {
      for (const name of names) {
        const bone = a.root.getObjectByName(name)
        if (bone) bone.scale.setScalar(mask & bit ? 1e-5 : 1)
      }
      if (a.kept[side]) a.holds[side] = mask & bit ? undefined : a.kept[side]
    }
    gone(HAND, -1, 'Held', 'Oar')
    gone(AID, 1, 'Aid')
    if (a.root.getObjectByName('Load')) {
      gone(LOAD, -1, 'Load')
      if (a.kept[1] === 'hang' && !a.root.getObjectByName('Aid')) a.holds[1] = mask & LOAD ? undefined : 'hang'
    }
    if (f.books) f.books.visible = !(mask & BOOKS)
  }
  // A frame with Will on foot here. `mode` is set while a panel is open;
  // in 'speech' the person Will is talking to turns to him and talks, and
  // the street goes on behind them at `input.pace` of its usual speed.
  function run(dt, input, mode) {
    uiTime += dt
    settle()
    if (scene.cutaway?.(dt)) return
    if (mode) {
      if (mode === 'speech' && (focus || spec.household?.speaker) && !will.handsBusy && !will.freeFeet) {
        const listener = { ...will, dx: 0, dz: 0, speed: 0, turn: 0, lean: 0, react: null, clock: uiTime }
        dress(figures[0], listener, 'idle', uiTime, dt)
        actor.root.position.y += will.y
        shadow.position.y += moves.floor()
        satchel(dt)
      }
      if (mode === 'speech' && focus) {
        const s = focus
        const to = atan2(will.x - s.x, will.z - s.z)
        s.angle += delta(to, s.angle) * (1 - Math.exp(-5.8 * dt))
        const q = {
          ...s,
          dx: 0,
          dz: 0,
          speed: 0,
          react: null,
          run: 0,
          turn: 0,
          lean: 0,
          look: 0,
          brake: 0,
          clock: uiTime,
          since: 0,
          prep: 0,
        }
        dress(figures[s.index], q, 'talk', uiTime, dt)
        if (!s.close) {
          // Their figure was made for this talk: take them from the crowd.
          s.close = true
          farPeople(onStreet, will, sim.clock + acc, within, { view, also: filled?.people })
        }
      }
      if (mode === 'speech' && input.pace) goOn(dt * input.pace)
      return
    }
    if (focus) {
      figures[focus.index].body = {}
      focus = null
    }
    roadCompany()
    acc += dt
    let steps = 0
    while (acc >= DT) {
      acc -= DT
      steps++
      drawn.from.copy(actor.root.position)
      will.handsBusy = !!props.held || !!actor.carryingWare || !!actor.restPose || !!will.motion.swim
      will.carryingBarrel = props.held === 'barrel'
      const drag = will.carryingBarrel ? 0.67 : 1
      world.step({
        x: input.x * drag, z: input.z * drag, impacts: props.impacts,
        drive: river && will.motion.swim ? river.drive : moves.drive,
        footing: river?.footing, time: input.time ?? sim.clock,
      })
      drops.step(DT)
      const close = will.storey || will.motion.swim ? [] : props.impacts.nearby(will.x, will.z)
      figures[0].cargo = close.length || figures[0].body.lifts?.some(Boolean) ? close : null
      dress(figures[0], will, 'idle', sim.clock, DT)
      actor.root.position.y += will.y
      const floor = moves.floor()
      shadow.position.y += floor
      shadow.visible = !will.motion.climb && !will.motion.grip && !will.motion.swim
      shadow.material.opacity = 0.89 / (1 + max(0, will.y - floor) * 2.47)
      actionPose(actor, will)
      satchel(DT)
      drench(DT, input.rain)
      props.step()
      trail.update(DT)
      scene.step?.()
      // The others are posed, and new figures worked on, once a picture. A
      // slow frame holds several steps, and doing it in each made it slower.
      if (acc < DT) townsfolk(will, steps)
    }
    if (steps) {
      around(steps, will, false)
      drawn.to.copy(actor.root.position)
      drawn.live = true
    }
    drawFar(dt, will)
    between(dt)
  }
  // The street behind a talk. Will and the person he is talking to keep
  // their places and are posed by `run`, on a clock of their own.
  function goOn(dt) {
    acc += dt
    let steps = 0
    const both = (focus ? [will, focus] : [will]).map((s) => [s, s.x, s.z, s.angle])
    while (acc >= DT) {
      acc -= DT
      steps++
      if (focus) focus.stay = sim.clock + 1.23
      world.step({ x: 0, z: 0, drive: moves.drive, impacts: props.impacts, time: sim.clock })
      for (const [s, x, z, angle] of both) Object.assign(s, { x, z, angle, vx: 0, vz: 0, speed: 0 })
      drops.step(DT)
      if (acc < DT) townsfolk(will, steps)
    }
    if (steps) around(steps, will, false)
    drawFar(dt, will)
  }
  // One step of the people, drawn by how far each is from `eye`: Will,
  // or the boat he is watching from.
  function townsfolk(eye, steps = 1) {
    // Where the street is full, the range is drawn in to hold no more than
    // the nearest `full`.
    ranks.length = 0
    for (const s of onStreet) {
      const d = distance(s, eye)
      s.off = d > 3 && d < (kept(s) ? favouredAt + 2 : detail + 4) && behind(s)
      if (d < detail && !s.off) ranks.push(d)
    }
    if (ranks.length > full) ranks.sort((a, b) => a - b)
    const room = ranks.length > full ? max(4.5, ranks[full]) : detail
    within += clamp(room - within, -0.06 * steps, 0.03 * steps)
    // The nearest person in range with no figure yet, or about to come
    // into range. Until theirs is built they are drawn with the crowd.
    let next = null,
      nextAt = Infinity
    for (const s of onStreet) {
      const d = distance(s, eye)
      const f = figures[s.index]
      if (f && s === focus) continue
      const reach = kept(s) ? favouredAt : within
      if (!f && !s.off && d < reach + 2 && d < nextAt && (kept(s) || !(d > 3 && parting(s, eye, d)))) {
        next = s
        nextAt = d
      }
      if (!f || s.off || d >= reach + (s.close ? 1.2 : 0)) {
        if (s.close && f) tuck(f)
        s.close = false
        if (d > reach + 13) park(s)
        continue
      }
      if (!s.close) {
        if (!s.unseen && !inStep(s)) continue
        s.close = true
      }
      // Keep passing figures and their shadows moving every tick even
      // where the more expensive bone solve runs at a lower frequency.
      const root = f.actor.root
      if (steps < 2 && d > 5 && root.visible && f.body.feet && Math.round(sim.clock / DT) % 2 !== s.index % 2) {
        root.position.x = f.shadow.position.x = s.x
        root.position.z = f.shadow.position.z = s.z
        root.rotation.y = f.shadow.rotation.y = s.angle
        continue
      }
      const elapsed = s.clock - f.body.clock
      dress(f, s, s.action, sim.clock, elapsed > 0 ? Math.min(0.083, elapsed) : DT)
      s.landing = 0
    }
    // A figure put by costs nothing to bring back. Otherwise the nearest
    // is begun once the one in hand is done, and the one in hand gets a
    // step of its making, or two when its person is at arm's length.
    if (next && parked.has(next.index)) fetchActor(next)
    else if (next && !making && (nextAt < 3.2 || sim.clock > rested)) making = { s: next, steps: begin(next) }
    if (!making) return
    const s = making.s,
      d = distance(s, eye)
    if (s.away || figures[s.index] || d > (kept(s) ? favouredAt : within) + 8) {
      making = null
      return
    }
    const began = performance.now()
    for (let i = d < 3.5 ? 2 : 1; i > 0 && performance.now() - began < 2; i--) {
      const step = making.steps.next()
      if (!step.done) continue
      making = null
      rested = sim.clock + 0.9
      built(step.value, s)
      break
    }
  }
  // Out of the picture, where the crowd's drawing does for a shadow. `unseen`
  // is kept, for they may change to a figure of their own before they are
  // seen again without waiting for a step.
  function behind(s) {
    if (!view.known) return false
    const x = s.x - view.x, z = s.z - view.z
    const ahead = (x * view.dx + z * view.dz) / (hypot(x, z) || 1)
    s.unseen = ahead < 0.62
    return ahead < (s.close ? 0.4 : 0.52)
  }
  // Drawing away from the eye, so that a figure begun now would hardly be
  // done before they were out of range.
  const parting = (s, eye, d) => (s.x - eye.x) * ((s.vx || 0) - (eye.vx || 0)) + (s.z - eye.z) * ((s.vz || 0) - (eye.vz || 0)) > 0.35 * d
  // Someone walking changes from the crowd's drawing to a figure of their
  // own as a foot comes down, so that the stride goes on: footing.js starts
  // a walker on that beat when told which foot has landed (`landing`).
  function inStep(s) {
    s.landing = 0
    if (s.speed < 0.4 || !Number.isFinite(s.phase)) return true
    const beat = sin(s.phase - 1.005)
    s.held = (s.held || 0) + 1
    if (Math.abs(beat) < 0.965 && s.held < 45) return false
    s.held = 0
    s.landing = Math.sign(beat)
    return true
  }
  // What follows a frame's steps: the walkers too far to model, one more
  // figure made ready, then the place's own things.
  function around(steps, eye, away) {
    scene.frame?.(steps, eye, away)
  }
  // The crowd moves on every frame, whether or not a step fell in it.
  function drawFar(dt, eye) {
    drops.render()
    if (filled) {
      const near = view.known && hypot(view.x - eye.x, view.z - eye.z) < 14
      filled.update(dt, near ? view : eye, near ? view : null)
    }
    farPeople(onStreet, eye, sim.clock + acc, within, { view, also: filled?.people })
  }
  // Will goes elsewhere (`on`), or comes back. While he is away the
  // people keep their day, no one gives way to him, and the place is
  // seen only through `apart`.
  function leave(on = true) {
    will.away = on
    if (!on) return
    roadCompany(true)
    farPeople(onStreet, will, sim.clock, within, { also: filled?.people })
    releaseAttention()
    aim(false)
    if (focus) figures[focus.index].body = {}
    focus = null
  }
  // Will steps out of the place without leaving it, into a boat or onto
  // any other ride, and back. The place goes on through `apart`.
  function aboard(on) {
    releaseAttention()
    will.away = on
    if (on) roadCompany(true)
    if (!on) figures[0].body = {}
  }
  // A frame of the place while Will is away, seen from `eye` (a boat on
  // the river, say). The people go about their day. Will's own figure is
  // not posed here.
  function apart(dt, eye) {
    if (scene.cutaway?.(0)) return
    acc += dt
    let steps = 0
    while (acc >= DT) {
      acc -= DT
      steps++
      world.step({ x: 0, z: 0, drive: moves.drive, impacts: props.impacts })
      drops.step(DT)
      if (acc < DT) townsfolk(eye, steps)
    }
    if (steps) around(steps, eye, true)
    drawFar(dt, eye)
    for (const a of onStreet) {
      const f = figures[a.index]
      if (f) f.actor.root.visible = a.close && !!f.body.feet && (!scene.shown || scene.shown(a, eye))
    }
  }
  // What Will can act on now: a ladder, a thing to pick up, the place's
  // own offer (`scene.reach`), or the person in front of him.
  let facing = null
  function near() {
    if (will.storey || will.motion.climb || will.motion.air || will.motion.swim) return null
    const ladder = moves.ladder()
    if (ladder && !props.held) return ladder
    if (will.y > 1) return null
    const item = props.near()
    if (item) return item
    const other = scene.reach?.()
    if (other) return other
    if (!talk && !guests.length) return null
    let candidate = null,
      best = 2.38
    for (const s of onStreet) {
      if (s.journey && s.stay > sim.clock) continue
      if (!talk && !s.own?.talk) continue
      let d = distance(will, s)
      if (d > 2.56 || !world.road.line(will, s, 0.018)) continue
      const angle = delta(atan2(s.x - will.x, will.z - s.z), ui.heading())
      d += 0.62 * (1 - cos(angle))
      // The place may draw Will to someone the story wants him to meet.
      d -= scene.pull?.(s) || 0
      // In a full street the one he is turned to keeps his attention, and
      // someone only walking by does not take it.
      if (s === facing) d -= 0.3
      else if (s.guest && s.speed > 0.4) d += 0.5
      if (d < best) {
        candidate = s
        best = d
      }
    }
    facing = candidate
    if (!candidate) return null
    const s = candidate, offer = scene.offer?.(s)
    // Nobody is passed the time of day at a run.
    if (!offer && will.speed > 3.4) return null
    return [offer || 'Talk to ' + s.name, () => greet(s), s]
  }
  // Once per drawn frame: whether the place's guides show, the line Will
  // hears best (returned for the place to show), and which figures show.
  const voiced = new WeakSet()
  function update(cam, mode, hidden) {
    const e = cam.matrixWorld.elements, flat = hypot(e[8], e[10]) || 1
    Object.assign(view, { x: cam.position.x, y: cam.position.y - (heightAt?.(cam.position.x, cam.position.z) || 0), z: cam.position.z, dx: -e[8] / flat, dz: -e[10] / flat, known: true })
    const shown = !mode && !hidden
    aim(shown)
    // In a talk nobody walks between the camera and the speaker.
    const talking = mode === 'speech' && focus
    if (!!talking !== !!talkView) leaveOut((talkView = talking ? {} : null) ? crossing : closeUp ? barred : null)
    if (talking) {
      Object.assign(talkView, { eye: { x: cam.position.x, z: cam.position.z }, to: { x: focus.x, z: focus.z }, half: 0.34, keep: [focus], deep: -0.2 })
      for (const a of onStreet) {
        const f = figures[a.index]
        if (f && a !== focus) f.actor.root.visible = !!a.close && !!f.body.feet && !crossing(a) && (!scene.shown || scene.shown(a, will))
      }
    }
    if (mode) return null
    const s = world.caption()
    if (s && !will.away && !voiced.has(s.speech)) {
      voiced.add(s.speech)
      effect('voice', s)
    }
    if (!shown) {
      if (closeUp && !mode) for (const a of onStreet) {
        const f = figures[a.index]
        if (f) f.actor.root.visible = !!a.close && !!f.body.feet && !inTheWay(a, closeUp)
      }
      return null
    }
    for (const a of onStreet) {
      if (!figures[a.index]) continue
      const root = figures[a.index].actor.root
      root.visible =
        !!a.close &&
        !!figures[a.index].body.feet &&
        hypot(a.x - cam.position.x, a.z - cam.position.z) > 0.59 &&
        (!scene.shown || scene.shown(a, will)) &&
        !(closeUp && !mode && inTheWay(a, closeUp))
    }
    return s
  }
  // A close view of something (src/ideas/shot.js): whoever stands between
  // the camera and what it looks at is left out of the picture.
  let closeUp = null
  const barred = (a) => inTheWay(a, closeUp)
  let talkView = null
  const crossing = (a) => inTheWay(a, talkView)
  function inTheWay(a, { eye, to, half, keep, wide = 0, deep = -0.42 }) {
    if (keep?.includes(a)) return false
    const dx = to.x - eye.x, dz = to.z - eye.z, d = hypot(dx, dz) || 1
    const x = a.x - eye.x, z = a.z - eye.z
    const along = (x * dx + z * dz) / d, side = Math.abs(x * dz - z * dx) / d
    return along > -0.7 && along < d + deep && side < max(wide, 0.42) + (half * max(0, along)) / d
  }
  function debug() {
    return {
      props: props.debug(),
      motion: moves.debug(),
      clock: sim.clock,
      drops: drops.debug(),
      models: figures.filter(Boolean).length,
      hits: sim.hits,
      actors: onStreet.map((s) => ({
        name: s.name,
        id: s.id,
        house: s.house,
        skin: s.d.skin,
        job: s.job,
        x: s.x,
        z: s.z,
        // Where the figure is drawn, if it is drawn, and its zone.
        y: s.close && figures[s.index].actor.root.visible
          ? figures[s.index].actor.root.position.y
          : distance(s, will) < 21 ? standIn(s).root.position.y : null,
        zone: (s.zone || world.ground).id,
        speech: s.speech?.until > sim.clock ? s.speech.line : null,
        a: s.angle,
        action: s.action,
        stop: s.stop,
        memory: s.memory,
        loaded: s.loaded,
      })),
    }
  }
  // Everyone near Will, as [figure, name, trade, id]: for the eyes that may
  // see him steal, and for playtest cameras. Someone the crowd's drawing has
  // in hand is given a plain stand-in that has their place, heading and eye
  // and a belt for a purse to hang from, but no limbs.
  const plain = new WeakMap()
  function standIn(s) {
    let q = plain.get(s)
    if (!q) {
      const { height, hip } = measure(s.d)
      const root = new T.Object3D(), hips = new T.Object3D()
      root.add(hips)
      hips.position.y = hip * height
      hips.scale.setScalar(height)
      plain.set(s, (q = { root, hips, profile: s.d, height, eye: 0.93 * height }))
    }
    q.root.position.set(s.x, (heightAt?.(s.x, s.z) || 0) + (s.lift || 0), s.z)
    q.root.rotation.y = s.angle
    return q
  }
  const portraits = (reach = 21) => {
    const out = []
    for (const s of onStreet)
      // A figure made for a talk may not be on show in the street yet.
      if (s.close || figures[s.index]?.actor.say) out.push([figures[s.index].actor, s.name, s.job, s.id])
      else if (distance(s, will) < reach) out.push([standIn(s), s.name, s.job, s.id])
    return out
  }
  // What the pointer can name here that moves: the people, the place's
  // own creatures (`scene.things`) and the things Will can pick up.
  const cards = new WeakMap()
  const proper = (s) => s.charAt(0).toUpperCase() + s.slice(1)
  function pointed() {
    const out = []
    for (const s of onStreet) {
      if (s.away || (!s.close && distance(s, will) > 21)) continue
      const actor = s.close ? figures[s.index].actor : standIn(s)
      if (!actor.root.visible) continue
      if (!cards.has(s))
        cards.set(s, s.own?.card?.(s) || card?.(s) || { kind: proper(s.title || s.job || 'passer-by'), name: s.name, note: '' })
      const h = actor.height
      out.push({ x: s.x, y: actor.root.position.y + 0.86 * h, z: s.z, r: 0.3, tall: 0.82 * h, thing: cards.get(s), who: s, face: s.angle })
    }
    scene.things?.(out)
    props.pointed(out)
    return out
  }
  // Fill the street with people (crowd/throng.js), or empty it.
  function fill(host) {
    filled?.clear()
    filled = host && throng({ ...host, hand: farPeople.hand, forget: farPeople.forget }, spec.seed)
    // The checks ask the ground too.
    return filled && Object.assign(filled, { stands, built: builtAt })
  }
  // Where a body may stand out of doors, and where a building or anything
  // else too tall to see over is.
  const stands = (x, z, r) => (!ground.free || ground.free(x, z, r, 0)) && world.road.clear({ x, z }, r) && !indoors(x, z) && !site?.swimmable?.(x, z)
  const builtAt = (x, z) => indoors(x, z) || tall(world.layout, x, z)
  const tall = (blocks, x, z) => blocks.some((b) => b.high === true && !(b.top < 2.9) &&
    x > b.x && x < b.X && z > b.z && z < b.Z && (!b.parts || blocked(b.parts, x, z, 0, 2)))
  function dispose() {
    filled?.clear()
    farPeople.dispose()
    props.remember()
    props.dispose()
    drops.dispose()
    for (const s of folk) release(s)
    for (const s of passing) release(s)
    for (const s of guests) release(s)
  }
  return {
    world,
    moves,
    props,
    drops,
    worn: (s) => farPeople.worn(s),
    restored,
    failed,
    groups: { crowd, things },
    effect,
    warp,
    day,
    run,
    apart,
    leave,
    aboard,
    admit,
    dismiss,
    fill,
    stands,
    built: builtAt,
    // The crowd as it is now, for tests.
    throng: () => filled,
    stride,
    near,
    update,
    // Trade and conversation can follow the same person through a crowd.
    // Never fetch a new actor for a person who is out of range or at home.
    actorFor: (s) => (!s.away && s.close ? figures[s.index]?.actor : null),
    talkTo(s) {
      if (talk && onStreet.includes(s) && distance(s, will) <= 2.56 && world.road.line(s, will, 0.018)) greet(s)
    },
    // The figure of a person, made now if need be, and the one in hand.
    figure: fetchActor,
    drawn: (s) => figures[s.index] || null,
    openView(v) {
      closeUp = v
      leaveOut(v ? barred : null)
    },
    // Whether someone standing here is left out of the picture, and so what he carries.
    leftOut: (at) => !!closeUp && inTheWay(at, closeUp),
    // Keep one person's own figure on show out to 21 metres.
    favour(s) {
      favoured = s
    },
    watch(s) {
      watched = s
    },
    watching: () => watched,
    // The person Will is talking to, posed facing him until the talk ends.
    attend(s) {
      focus = s
    },
    // Will speaks to someone: they stop, turn to him and stay while the
    // talk lasts. Returns their figure, for the camera.
    meet(s) {
      focus = s
      s.stay = sim.clock + 1.23
      s.memory.visits++
      return fetchActor(s).actor
    },
    // Who that is, or was last.
    get addressed() {
      return focus
    },
    get onStreet() {
      return onStreet
    },
    portraits,
    things: pointed,
    debug,
    dispose,
  }
}
