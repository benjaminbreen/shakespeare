// One frame of the game, in a fixed order.
import { sound } from '../sound.js'
import { G, $, params, min } from './session.js'
import { cam, draw, lite } from './stage.js'
import { inRoom, walk, pose } from './player.js'
import { camera } from './camera.js'
import { voice, hideToast } from './panels.js'
import { nearby } from './interact.js'
import { tips } from './pointer.js'
import { people } from './crowd.js'
import { remember, deadline } from './travel.js'
import { boat, lane, reach, room, wherry } from '../places/bankside.js'

let last = 0,
  frames = 0

function render(now) {
  const { writing } = G
  if (writing?.active()) {
    last = now
    // A note left open on the street would lie over the book.
    tips.update(now / 1000, false)
    sound()
    if (G.repaintBook && writing.reading() && !window.skipDrawing) {
      draw(G.t, 0, cam, G.period, boat, G.stroke, inRoom() && !G.ride, lite, G.district, G.weather)
      G.repaintBook = false
    }
    requestAnimationFrame(render)
    return
  }
  const dt = last ? min(0.065, (now - last) / 1000) : 0.016
  last = now
  G.t += dt
  hideToast()
  voice()
  walk(dt)
  G.district?.stream?.update(G.mode === 'playback' ? { x: 0, z: 23 } : G.p)
  if (G.city && G.t >= deadline) remember()
  if (!G.city) {
    people(dt)
    wherry(dt)
    pose(dt)
  }
  if (G.district) G.district.update(G.t, G.p)
  else {
    lane(G.t, dt)
    reach(G.t, dt, G.period)
  }
  camera(dt)
  if (G.city) {
    cam.updateMatrixWorld()
    G.city.update(cam, G.mode, G.hidden || !!G.composition)
  }
  if (!G.district) room(G.t, cam)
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
  // A press is a drag only once it has moved. Until then it may be a click on the note.
  tips.update(now / 1000, !!G.drag && G.drag.travel >= 7)
  sound()
  G.writing?.frame({
    p: G.p,
    yaw: G.yaw,
    cam,
    will: G.will,
    t: G.t,
    dt,
    district: G.district,
    mode: G.mode,
    first: G.first,
    traveller: G.traveller,
    weather: G.weather,
    period: G.period,
    ride: G.ride,
    residents: G.residents,
    hidden: G.hidden || !!G.composition,
    bookOfCheap: G.bookOfCheap,
    city: G.city,
  })
  if (!params.has('check') || !window.skipDrawing)
    draw(G.t, dt, cam, G.period, boat, G.stroke, inRoom() && !G.ride, lite, G.district, G.weather)
  if (!G.ready && ++frames >= 2) {
    G.ready = true
    $('start').style.opacity = '0'
  }
  requestAnimationFrame(render)
}

export function startLoop() {
  requestAnimationFrame(render)
}
