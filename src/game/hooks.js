// What scripts and the console can reach: gameSettings always, and with
// ?check in the address the hooks the tests drive the game through.
import { all as allThings } from '../things/labels.js'
import { settings } from '../settings.js'
import { G, sin, cos, atan2, abs, max, clamp, vec, params } from './session.js'
import { Frustum, Matrix4 } from 'three'
import { world, cam, renderer, lite, scene } from './stage.js'
import { wardrobe, inRoom, place, roamMoves } from './player.js'
import { close, menu, applySettings, spoken, speaker } from './panels.js'
import { tips } from './pointer.js'
import { cast, ferryman, words, heard, read } from '../places/bankside.js'
import { clock } from '../world/clock.js'
import { frame, toLocal } from '../world/thames.js'
import { paused } from './front.js'
import { crossingNow, cross } from './crossing.js'
import { inRose } from './panels.js'
import { pace } from './stage.js'

// ?check starts the game for the checks: no title, time stepped by hand.
// ?hooks installs the same hooks in an ordinary start, so a check can watch
// the game as a player meets it.
const bankside = (v) => [toLocal(v.x, v.z)[0], v.y - frame.y, toLocal(v.x, v.z)[1]]
export function startHooks() {
  if (location.search.includes('check') || params.has('hooks')) {
    window.debugGame = () => ({
      p: G.will.root.getWorldPosition(vec()).toArray(),
      // On Bankside and on the water, where Will is in Bankside's own
      // numbers (src/world/thames.js), and where the wherry lies.
      carried: G.props?.held,
      local: G.place.id === 'bank' ? bankside(G.will.root.getWorldPosition(vec())) : null,
      dock: G.dock,
      room: inRoom(),
      heist: G.place.heist?.debug(),
      theft: G.thief?.debug(),
      house: G.place.household?.debug(G.p),
      city: G.city?.debug(),
      writing: G.district?.close?.writer?.group.visible,
      merchant: G.writing?.near()?.id,
      equipment: G.writing?.worn(),
      motion: G.city?.moves.debug() || roamMoves.debug(),
      stream: G.district?.stream?.stats(),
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
      cam: cam.position.toArray(),
      first: G.first,
      mode: G.mode,
      period: G.period,
      // The clock: minutes since the start of 1 October, the hour of the
      // day, whether a light is held, and the minutes of play in a day.
      clock: { minutes: clock.minutes, hour: clock.hour(), held: clock.held, dayLength: clock.dayLength },
      // The title or pause screen is up; the Rose is open over the game;
      // the picture scale the frame budget has settled on.
      paused: paused(),
      crossing: crossingNow(),
      // Entries in the commonplace book.
      notes: G.writing?.count(),
      rose: inRose(),
      scale: pace.scale,
      t: G.t,
      heard,
      read,
      draws: renderer.info.render.calls,
      tri: renderer.info.render.triangles,
      profiles: wardrobe ? [G.will, ...cast, ferryman].map((p) => p.profile) : undefined,
      t: G.t,
      ready: G.ready,
    })
    window.streetTools = () => G.props?.debug()
    window.streetMap = () => G.district?.blocks
    window.streetDoors = () => G.place.entries?.lots.map((q) => ({
      id: q.id, trade: q.trade, name: q.name, latch: q.latch, broken: q.broken,
      swing: q.swing, built: !!q.room, yaw: q.yaw, door: q.at(q.doorX, 0),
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
      ...(G.city
        ? G.city.portraits()
        : G.residents.map((m) => [
            m,
            G.place.who(m)?.name || words[m.line]?.[0] || m.kind,
            m.story || m.line,
          ])),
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
      tip: () => (tips.shown() ? { ...tips.shown(), held: tips.held() } : null),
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
