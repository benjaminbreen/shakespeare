import { roomState } from './house-life.js'
// What scripts and the console can reach: gameSettings always, and with
// ?check in the address the hooks the tests drive the game through.
import { all as allThings } from '../things/labels.js'
import { S, settings } from '../settings.js'
import { vantage } from '../world/vantage.js'
import { noticeState, say, find } from './notices.js'
import { G, $, sin, cos, atan2, abs, max, clamp, vec, params } from './session.js'
import {
  Frustum, Matrix4, Group, Mesh, MeshLambertMaterial, MeshBasicMaterial, MeshStandardMaterial, CircleGeometry, SphereGeometry, BackSide,
} from 'three'
import { makePerson } from '../players.js'
import { londoner, roll } from '../people.js'
import { world, cam, renderer, lite, scene } from './stage.js'
import { roomView } from './room-view.js'
import { wardrobe, inRoom, place } from './player.js'
import { close, menu, applySettings, spoken, speaker } from './panels.js'
import { tips } from './pointer.js'
import { bank, ferryman, heard, read } from '../places/bankside.js'
import { clock } from '../world/clock.js'
import { frame, toLocal } from '../world/thames.js'
import { read as readBook, state as reading } from '../reading/reader.js'
import { byId } from '../things/books.js'
import { paused } from './front.js'
import { crossingNow, cross } from './crossing.js'
import { reset, visit } from './travel.js'
import { walks } from '../places/settlements.js'
import { inRose } from './panels.js'
import { pace } from './stage.js'
import { cameraState } from './camera.js'
import { flightState } from './flight.js'

// ?check starts the game for the checks: no title, time stepped by hand.
// ?hooks installs the same hooks in an ordinary start, so a check can watch
// the game as a player meets it.
// The census draws a crowd of generated people for judging variety. This is
// the one place that asks the generator for a person, so a new generator
// needs only this function changed.
// `where` is the generator's context: place, weather, hour, rank or trade.
function sample(n, seed, where = {}) {
  // With a rank or trade asked for and no kind, the generator chooses the sex and kind.
  const kinds = where.rank || where.trade || where.female !== undefined ? Array(n).fill(undefined) : streetKinds(n, seed)
  return kinds.map((kind, i) => {
    const id = (seed + 1543 * (i + 1)) & 0x7fffffff
    return { ...londoner(id, kind ? { kind, ...where } : where), streetDetail: true }
  })
}
// The mix a street gets: women about two in five, the men's kinds sharing the rest.
function streetKinds(n, seed) {
  const men = [...new Set(roll.map((r) => r.kind))].filter((k) => k !== 'will' && k !== 'woman')
  let a = (seed * 2654435761) >>> 0
  const next = () => ((a = (Math.imul(a ^ (a >>> 15), 2246822507) + 0x6d2b79f5) >>> 0) / 4294967296)
  return Array.from({ length: n }, () => (next() < 0.4 ? 'woman' : men[Math.floor(next() * men.length)]))
}
// Stand the people in even daylight on plain ground with nothing else drawn.
// Only one is shown at a time, so the camera never sees a neighbour. The
// world is hidden by wrapping the render call, so nothing in it needs to
// know, and stop() puts the call back.
function census() {
  let stage = null
  const out = {
    sample,
    start(n, seed, where = {}) {
      return out.replay(sample(n, seed, where))
    },
    // The portrait sheets can replay a saved cast even after generation changes.
    replay(rows, { fine = false, bare = false, clay = false } = {}) {
      if (stage) out.stop()
      const root = world3()
      const group = new Group()
      group.name = 'census'
      const sun = [...lights()].find((l) => l.isDirectionalLight && l.intensity > 0)
      const toSun = sun ? sun.position.clone().sub(sun.target.position) : vec(0, 1, 1)
      const plaster = clay && new MeshStandardMaterial({ color: 0xb3ada5, roughness: 0.92 })
      const people = rows.map((profile) => {
        if (bare || clay) profile = { ...profile, under: 'none', hat: 'none' }
        if (clay) profile.beard = 'clean'
        const actor = makePerson(profile.kind, profile.slot, profile, fine)
        if (bare || clay) actor.head.getObjectByName('Hair').visible = false
        if (clay) actor.head.getObjectByName('Expression').children[0].material = plaster
        actor.root.visible = false
        group.add(actor.root)
        return { profile, actor }
      })
      const ground = new Mesh(new CircleGeometry(60, 48), new MeshLambertMaterial({ color: 0xaaa393 }))
      ground.rotation.x = -Math.PI / 2
      ground.receiveShadow = true
      const dome = new Mesh(new SphereGeometry(59, 24, 12), new MeshBasicMaterial({ color: 0xd8d2c4, side: BackSide, fog: false }))
      group.add(ground, dome)
      group.position.copy(root)
      scene.add(group)
      const real = renderer.render
      // Shadows come out of the sun's own box, which follows the player, so
      // the stage stands where the player stands.
      renderer.render = function (s, c) {
        const hidden = s === scene ? scene.children.filter((o) => o.visible && o !== group && !o.isLight) : []
        for (const o of hidden) o.visible = false
        try {
          return real.call(this, s, c)
        } finally {
          for (const o of hidden) o.visible = true
        }
      }
      stage = { group, people, ground, dome, plaster, real, around: atan2(toSun.x, toSun.z) + 0.5, before: G.composition, t: 0 }
      return rows
    },
    // Show person i seen from `turn` radians round from the front, whole
    // ('body') or from the chest up ('face').
    show(i, part = 'body', turn = 0, expression) {
      const { group, people, around } = stage
      people.forEach((q, k) => (q.actor.root.visible = k === i))
      const { actor, profile } = people[i]
      actor.root.position.set(0, 0, 0)
      actor.root.rotation.y = around + turn
      // Let the breathing and weight settle into an easy stand.
      for (let k = 0; k < 24; k++) {
        const t = (part === 'head' ? k : stage.t++) / 30
        actor.update(t, 1 / 30, 0, 'idle', undefined, expression)
      }
      group.updateWorldMatrix(true, true)
      if (part === 'head') {
        const target = actor.head.localToWorld(vec(0, 0.055, 0.02))
        const distance = 1.05 * Math.max(0.8, actor.height)
        const eye = target.clone().add(vec(sin(around) * distance, 0.02, cos(around) * distance))
        G.composition = { subject: false, eye: eye.toArray(), aim: target.toArray(), fov: 20 }
        return
      }
      const eye = actor.head.localToWorld(vec(0, 0.075, 0.03))
      const c = group.position
      const body = part === 'body'
      const d = body ? 6 : 2.5
      const aimY = body ? c.y + 0.98 : eye.y - 0.14
      const a = around
      G.composition = {
        subject: false,
        eye: [c.x + sin(a) * d, aimY, c.z + cos(a) * d],
        aim: [c.x, aimY, c.z],
        fov: 20,
      }
      return { height: profile.height }
    },
    stop() {
      if (!stage) return
      renderer.render = stage.real
      scene.remove(stage.group)
      stage.group.traverse((o) => {
        o.geometry?.dispose()
        o.skeleton?.dispose()
      })
      stage.ground.material.dispose()
      stage.dome.material.dispose()
      if (stage.plaster) stage.plaster.dispose()
      G.composition = stage.before
      stage = null
    },
  }
  return out
}
const lights = () => scene.children.flatMap((o) => (o.isLight ? [o] : []))
const world3 = () => G.will.root.getWorldPosition(vec())
const bankside = (v) => [toLocal(v.x, v.z)[0], v.y - frame.y, toLocal(v.x, v.z)[1]]
export function startHooks() {
  if (location.search.includes('check') || params.has('hooks')) {
    // What there is to notice here, and what Will is attending to.
    Object.defineProperty(window, 'gameIdeas', { get: () => G.ideas, configurable: true })
    window.gameNews = { say, find }
    window.gameBook = {
      open: (id, at) => void readBook(byId(id).book, { at }),
      state: reading,
    }
    // For the checks: the six views on Bankside, or a walk by its place in
    // the list (7 the City, 8, 9, 0).
    window.travelTo = (n) => (n > 0 && n < 7 ? reset(+n) : visit(Object.keys(walks)[(+n + 3) % 10]))
    window.debugGame = () => ({
      p: G.will.root.getWorldPosition(vec()).toArray(),
      // On Bankside and on the water, where Will is in Bankside's own
      // numbers (src/world/thames.js), and where the wherry lies.
      carried: G.props?.held,
      swimming: !!G.walker.motion.swim,
      local: G.place.id === 'bank' ? bankside(G.will.root.getWorldPosition(vec())) : null,
      dock: G.dock,
      room: inRoom(),
      heist: G.place.heist?.debug(),
      theft: G.thief?.debug(),
      trouble: G.trouble?.debug(),
      house: G.place.household?.debug(G.p),
      city: G.city?.debug(),
      // The people of a place outside the City (the City's are under `city`).
      town: G.city ? undefined : G.town.debug(),
      writing: G.district?.close?.writer?.group.visible,
      merchant: G.writing?.near()?.id,
      equipment: G.writing?.worn(),
      motion: G.town.moves.debug(),
      // What people have let fall (src/town/drops.js).
      drops: G.town.drops.debug(),
      stream: G.place.stream?.stats(),
      yaw: G.yaw,
      pitch: G.pitch,
      walk: G.place.id,
      doors: G.district?.rooms.map((q) => [q.key, ...q.approach]),
      seed: G.seed,
      weather: G.weather,
      landmark: G.district?.recipe.marker,
      plots: G.district?.plots,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      ride: !!G.ride,
      // A hired horse under Will (src/game/riding.js).
      mount: G.mount ? { x: G.mount.steed.x, z: G.mount.steed.z, a: G.mount.a, v: G.mount.v, stop: G.mount.stop } : null,
      cam: cam.position.toArray(),
      first: G.first,
      mode: G.mode,
      flight: flightState(),
      period: G.period,
      // The clock: minutes since the start of 1 October, the hour of the
      // day, whether a light is held, and the minutes of play in a day.
      clock: { minutes: clock.minutes, hour: clock.hour(), held: clock.held, dayLength: clock.dayLength },
      // The title or pause screen is up; the Rose is open over the game;
      // the picture scale the frame budget has settled on.
      paused: paused(),
      crossing: crossingNow(),
      // What the screen is saying: the news, and which key is named.
      news: noticeState(),
      asks: G.prompt,
      // Entries in the Notebook.
      notes: G.writing?.count(),
      rose: inRose(),
      scale: pace.scale,
      every: pace.every,
      eased: pace.eased,
      t: G.t,
      heard,
      read,
      draws: renderer.info.render.calls,
      tri: renderer.info.render.triangles,
      profiles: wardrobe ? [G.will.profile, ...bank.town.world.folk.map((s) => s.d), ferryman.profile] : undefined,
      t: G.t,
      ready: G.ready,
    })
    window.roomView = roomView
    window.houseLife = roomState
    window.streetTools = () => G.props?.debug()
    window.streetMap = () => G.district?.blocks
    // What the scene still holds of the uploads the renderer counts: each
    // geometry that has been drawn, and the bone texture of each figure. The
    // rest of the renderer's count has left the scene and should not grow.
    window.sceneHolds = () => {
      const geometries = new Set(), bones = new Set()
      scene.traverse((o) => {
        // The renderer listens for the disposal of every geometry it uploads.
        if (o.geometry?._listeners?.dispose?.length) geometries.add(o.geometry)
        const bone = o.skeleton?.boneTexture
        if (bone && renderer.properties.has(bone)) bones.add(bone)
      })
      return { geometries: geometries.size, bones: bones.size }
    }
    window.streetDoors = () => G.place.entries && [...G.place.entries.lots, ...G.place.entries.survey].map((q) => ({
      id: q.id, trade: q.trade, name: q.name, latch: q.latch, broken: q.broken,
      swing: q.swing, built: !!q.room, yaw: q.yaw, rise: q.rise || 0, door: q.at(q.doorX, 0),
      approach: q.at(q.doorX, 1.3), window: q.at(q.windowX, q.lip + 1.35),
      inside: q.at(q.doorX, -1.15), width: q.width, depth: q.depth,
    }))
    window.composeView = (eye, aim, fov = 51, subject = false) => {
      G.composition = eye ? { eye, aim, fov, subject } : null
    }
    window.inspectView = (x, z, a, v, f = false, level) => {
      G.composition = null
      close()
      G.inspecting = false
      G.first = f
      place(x, z, a, v, level)
    }
    // Playtest hooks for tests/play.mjs. Each person reports an eye-level point
    // and the way the head faces, so a script can frame anyone by name.
    const sighted = (person, name, extra) => {
      person.root.updateWorldMatrix(true, true)
      return {
        name,
        kind: person.root.name,
        x: person.root.position.x,
        z: person.root.position.z,
        height: person.height,
        eyes: person.head
          ? person.head.localToWorld(vec(0, 0.075, 0.03)).toArray()
          : person.root.localToWorld(vec(0, person.eye, 0.03)).toArray(),
        facing: vec(0, 0, 1).transformDirection((person.head || person.root).matrixWorld).toArray(),
        shown: person.root.visible,
        ...extra,
      }
    }
    const roster = () => [
      [G.will, 'Will'],
      ...(G.place.heist ? [[G.place.heist.guard.actor, 'Ned', 'Watchman']] : []),
      ...(G.place.household?.people || []).filter((m) => m.root.visible).map((m) => [m, m.name, m.trade]),
      ...G.town.portraits(),
    ]
    const framing = {
      face: [0.075, 0, 0.82, 27],
      bust: [0, -0.13, 1.45, 30],
      body: [0, -0.74, 3.3, 34],
      hands: [0, -0.72, 1.25, 30],
      feet: [0, -1.45, 1.3, 30],
    }
    window.playtest = {
      people: () => roster().map(([actor, name, job]) => sighted(actor, name, { job })),
      // What is in the picture, by the named groups it hangs under, to
      // `depth` levels: the meshes in view and their triangles. For finding
      // what a view costs.
      drawn(depth = 2) {
        const view = new Frustum().setFromProjectionMatrix(
          new Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
        )
        const out = {}
        const walk = (o, label, level) => {
          if (!o.visible) return
          if (level <= depth && o.name) label = label ? label + ' / ' + o.name : o.name
          if ((o.isMesh || o.isPoints || o.isLine) && (!o.frustumCulled || view.intersectsObject(o))) {
            const e = (out[label || '(unnamed)'] ||= { meshes: 0, tris: 0 })
            e.meshes++
            const g = o.geometry
            e.tris += Math.round((Math.min(g.drawRange.count, g.index ? g.index.count : g.attributes.position?.count || 0) / 3) * (o.count || 1))
          }
          for (const c of o.children) walk(c, label, level + 1)
        }
        for (const c of scene.children) walk(c, '', 1)
        return Object.entries(out)
          .sort((a, b) => b[1].meshes - a[1].meshes)
          .map(([name, e]) => `${e.meshes} · ${e.tris} · ${name}`)
      },
      // Everything the pointer can name, with its place in the window.
      things() {
        const r = world.getBoundingClientRect()
        const eye = cam.getWorldPosition(vec())
        return allThings().map((m) => {
          const v = vec(m.x, m.y, m.z)
          const distance = v.distanceTo(eye)
          const ahead = v.clone().sub(eye).dot(cam.getWorldDirection(vec())) > 0
          v.project(cam)
          const x = r.left + ((v.x + 1) / 2) * r.width,
            y = r.top + ((1 - v.y) / 2) * r.height
          return {
            kind: m.thing.kind,
            name: m.thing.name,
            at: [+m.x.toFixed(2), +m.y.toFixed(2), +m.z.toFixed(2)],
            distance,
            x,
            y,
            seen: ahead && abs(v.x) < 0.96 && abs(v.y) < 0.96 && tips.at(x, y) === m.thing,
          }
        })
      },
      census: census(),
      thingAt: (x, y) => tips.at(x, y),
      // Whose mouth is following the line on show, if anyone's.
      // In a trade or language conversation the portrait speaks instead.
      speaking() {
        if (speaker) return { text: spoken?.text, figure: !!speaker.update }
        const sitter = roster().find(([actor]) => actor.say)
        return sitter ? { text: sitter[0].say.text, figure: true, portrait: true } : null
      },
      // Will's carriage, for checks: how far he leans and where the satchel hangs.
      carriage: () => {
        const { will } = G
        return {
          lean: +will.spine.rotation.x.toFixed(3),
          bank: +will.spine.rotation.z.toFixed(3),
          turn: +will.spine.rotation.y.toFixed(3),
          head: [+will.head.rotation.x.toFixed(3), +will.head.rotation.y.toFixed(3)],
          satchel: will.satchel ? will.satchel.rotation.toArray().slice(0, 3).map((v) => +v.toFixed(3)) : null,
        }
      },
      tip() {
        const t = tips.shown()
        return t && { kind: t.kind, name: t.name, also: t.also, by: t.by, note: t.note, link: t.link, held: tips.held() }
      },
      // Keep a camera on one person as they move. `around` turns the camera
      // about them, measured from the direction the head faces.
      follow(name, part = 'face', o = {}) {
        const entry = roster().find((q) => q[1] === name)
        if (!entry) return false
        const [right, drop, away, fov] = framing[part] || framing.face
        G.composition = {
          subject: true,
          track() {
            const q = sighted(entry[0], name)
            const k = q.height
            const a = atan2(q.facing[0], q.facing[2]) + (o.around || 0)
            const d = (o.distance || away) * k
            const aim = [q.eyes[0], q.eyes[1] + drop * k, q.eyes[2]]
            const x = aim[0] + sin(a) * d + cos(a) * right * k,
              z = aim[2] + cos(a) * d - sin(a) * right * k
            return {
              // Never under the ground, which falls away south of the cathedral.
              eye: [x, max(G.place.groundAt(x, z) + 0.12, aim[1] + (o.rise || 0) * k), z],
              aim,
              fov: o.fov || fov,
            }
          },
        }
        return true
      },
      // Cross the river as a wherry would: to 'city' or to 'bank'.
      cross,
      set(o) {
        if (o.period !== undefined) G.period = o.period
        if (o.minutes !== undefined) clock.minutes = o.minutes
        if (o.dayLength !== undefined) clock.dayLength = o.dayLength
        if (o.weather !== undefined) G.weather = o.weather
        if (o.first !== undefined) G.first = o.first
        if (o.zoom !== undefined) G.boom = G.zoom = clamp(o.zoom, 1.62, 5.44)
        if (o.style !== undefined) settings.set('camera.style', o.style)
        if (o.reach !== undefined) G.reach = clamp(o.reach, 0, 1)
        if (o.yaw !== undefined) G.yaw = o.yaw
        if (o.pitch !== undefined) G.pitch = o.pitch
        if (o.lite !== undefined) settings.set('picture.quality', o.lite ? 'light' : 'fine')
        if (o.hud !== undefined) {
          G.hidden = !o.hud
          document.body.classList.toggle('hide', G.hidden)
        }
      },
      view: () => ({
        yaw: G.yaw,
        pitch: G.pitch,
        zoom: G.zoom,
        boom: G.boom,
        reach: G.reach,
        style: S.camera.style,
        // How far the camera has climbed into the survey, and where the
        // ring that marks Will stands, in pixels.
        aloft: vantage.amount,
        mark: $('mark').hidden ? null : $('mark').style.transform,
        ...cameraState(),
        fov: cam.fov,
        look: vec(0, 0, -1).applyQuaternion(cam.quaternion).toArray(),
        first: G.first,
        lite,
        hidden: G.hidden,
        period: G.period,
        weather: G.weather,
        mode: G.mode,
        target: !!G.target,
      }),
    }
  }
  window.gameSettings = {
    ...settings,
    // Reload now if a figure setting is waiting. Returns false when nothing is.
    apply: () => applySettings(),
    open: (tab) => menu(tab),
  }
}
