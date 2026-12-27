import { advanceRooms, finishRooms } from './house-life.js'
// One frame of the game, in a fixed order.
import { hearMusic } from './hearing.js'
import { sound } from '../sound.js'
import { G, $, params, min } from './session.js'
import { cam, draw, lite, pace, refit } from './stage.js'
import { inRoom, walk, pose } from './player.js'
import { camera } from './camera.js'
import { voice, say, inRose } from './panels.js'
import { catchUp } from './slices.js'
import { paused, streetShown } from './front.js'
import { afterFrame } from './warm.js'
import { photographsPending } from '../world/photographs.js'
import { nearby } from './interact.js'
import { tips } from './pointer.js'
import { indoors } from './crowd.js'
import { remember, deadline, shores, onFoot } from './travel.js'
import { boat } from '../places/bankside.js'
import { stirAir } from '../world/air.js'
import { clock } from '../world/clock.js'
import { shadows } from '../world/lanterns.js'
import { hud, overheard } from './hud.js'
import { chart } from './map.js'
import { inFlight, stepFlight, drawFlight, flightFocus } from './flight.js'

let last = 0,
  // How long the last frame kept this thread, milliseconds.
  worked = 0,
  spent = 0,
  frames = 0,
  // The paused street has been drawn.
  held = false
// What the player is told when the clock brings on the evening or the night.
const bells = ['Six in the morning', 'Four in the afternoon', 'Eight at night']

const picture = (dt) =>
  draw(G.t, dt, cam, clock.light(), boat, G.stroke, inRoom() && !G.ride && !inFlight(), lite, G.district, G.weather, G.place.entries)

// The first frame, for its programs to be built before it is drawn. The
// people come in and the camera takes its place, and no time passes.
export const rehearsal = {
  set() {
    walk(0)
    camera(0)
    G.place.entries?.view(cam)
    cam.updateMatrixWorld()
    G.place.update(G.t, 0, G)
    G.town.update(cam, G.mode, false)
  },
  draw: () => picture(0),
}

function render(now) {
  const { writing } = G
  // The map is a still page. No city simulation, action or GPU frames
  // while reading it. An explicit trip charges the same clock on arrival.
  if (G.mode === 'map') {
    last = 0
    requestAnimationFrame(render)
    return
  }
  if (writing?.active()) {
    last = now
    // A note left open on the street would lie over the book.
    tips.update(now / 1000, false)
    sound()
    if (G.repaintBook && writing.reading() && !window.skipDrawing) {
      picture(0)
      G.repaintBook = false
    }
    requestAnimationFrame(render)
    return
  }
  // The Rose draws on its own canvas above this one. The game waits.
  if (inRose()) {
    last = 0
    requestAnimationFrame(render)
    return
  }
  // The title and pause screen holds the street still behind it. The
  // street is drawn once, and again if the window changes size.
  if (paused() && G.ready) {
    last = 0
    catchUp(20)
    sound()
    if ((!held || G.repaintBook) && !window.skipDrawing)
      picture(0)
    held = true
    G.repaintBook = false
    requestAnimationFrame(render)
    return
  }
  held = false
  // On a fast screen that this machine cannot keep up with, every second beat
  // goes by undrawn. How that and the scale of the picture are settled is in
  // src/world/budget.js.
  if (last && now - last < pace.least) {
    requestAnimationFrame(render)
    return
  }
  const began = performance.now()
  if (last && !document.hidden && pace.frame(now - last, worked, spent) !== null) refit()
  const dt = last ? min(0.065, (now - last) / 1000) : 0.016
  last = now
  G.t += dt
  // Time passes while Will is out in the world. The writing desk and the
  // Rose stop this loop, and a played-back scene is outside time. An open
  // book may be read for as long as the player likes.
  const hour = G.period
  const gone = G.mode === 'playback' || G.mode === 'book' || G.mode === 'travel' ? 0 : clock.pass(dt)
  if (gone) {
    G.writing?.drift(gone)
    if (G.period !== hour) say(bells[G.period])
  }
  voice()
  advanceRooms(dt)
  G.thief.before()
  walk(dt)
  onFoot()
  stepFlight(dt)
  const focus = flightFocus()
  G.place.stream?.update(G.mode === 'playback' ? { x: 0, z: 23 } : focus || G.p)
  if (G.t >= deadline && G.mode !== 'travel') remember()
  G.place.carry(dt)
  pose(dt)
  G.place.update(G.t, dt, G)
  G.thief.update(dt)
  G.hands?.update(dt)
  G.suit?.update(dt)
  shores(dt, focus)
  catchUp(3)
  G.ideas?.update(dt)
  camera(dt)
  if (!focus) G.place.entries?.view(cam)
  indoors(dt)
  cam.updateMatrixWorld()
  const speaker = G.town.update(cam, G.mode, G.hidden || !!G.composition || G.mode === 'travel')
  stirAir(G.p, !G.mode && !G.ride ? G.walker : null, G.town.world.folk, dt, G.place.household?.people)
  // At a hatch, listening in, the street's talk gives way to the room's.
  overheard(G.ride || G.thief.listening || G.mode === 'travel' ? null : speaker)
  G.place.light(G.t, cam)
  G.writing?.streetUpdate({
    city: G.city,
    p: G.p,
    yaw: G.yaw,
    t: G.t,
    dt,
    cam,
    period: G.period,
    mode: G.mode,
    hidden: G.hidden || !!G.composition,
  })
  nearby()
  hud(dt)
  chart(dt)
  hearMusic()
  // A press is a drag only once it has moved. Until then it may be a click on the note.
  tips.update(now / 1000, !!G.drag && G.drag.travel >= 7)
  sound()
  G.writing?.frame({
    filching: !!G.thief.hint(),
    p: G.p,
    yaw: G.yaw,
    cam,
    will: G.will,
    t: G.t,
    dt,
    district: G.district,
    mode: G.mode,
    first: G.first,
    traveller: G.walker,
    weather: G.weather,
    period: G.period,
    ride: G.ride,
    // The people of the place, and a way to keep two of them where a
    // scene wants them (src/writing/field).
    residents: G.town.world.folk,
    // A staged scene is set as Will arrives, so its people start in place.
    hold: (s, x, z, other) => {
      Object.assign(s, { x, z, vx: 0, vz: 0 })
      G.town.world.order(s, { x, z }, other, 'talk', Infinity)
    },
    free: (s) => (s.order = null),
    hidden: G.hidden || !!G.composition,
    bookOfCheap: G.bookOfCheap,
    city: G.city,
  })
  G.thief.pose()
  G.hands?.pose()
  finishRooms(dt)
  // Whose shadows the lanterns throw.
  shadows(G.ride ? null : G.will.root.position, 1.72, G.town.onStreet)
  // Only what comes before the drawing is surely the page's own work. A call to
  // draw waits its turn when the card is behind.
  worked = performance.now() - began
  if (!params.has('check') || !window.skipDrawing) {
    picture(dt)
    drawFlight()
  }
  afterFrame()
  // A check steps the game itself, so it waits here for the photographs.
  if (!G.ready && ++frames >= 2 && !photographsPending()) {
    G.ready = true
    $('start').style.opacity = '0'
    streetShown()
  }
  spent = performance.now() - began
  requestAnimationFrame(render)
}

export function startLoop() {
  requestAnimationFrame(render)
}
