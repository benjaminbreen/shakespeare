// The canvas, scene, camera and renderer, the sky and light that draw each
// frame, and the drawings on the HUD.
import * as T from 'three'
import '../world/still.js'
import { day } from '../river.js'
import { clock } from '../world/clock.js'
import { listen } from '../sound.js'
import { S } from '../settings.js'
import { G, $, params, min } from './session.js'
import { governor, judge } from '../world/budget.js'
import { vitality } from '../world/vitality.js'

export const world = $('world')
export let scene, cam, renderer, draw
export let lite = S.picture.quality === 'light'
// Holds the pace by drawing fewer pixels when frames run slow. The checks
// step time by hand and always draw at full scale.
export const pace = governor({ on: S.picture.steady && !params.has('check') })

function fail(s) {
  $('start').style.opacity = 1
  $('start').firstElementChild.hidden = false
  $('status').textContent = s
}

const viewport = new T.Vector2()
const touch = matchMedia('(pointer: coarse)').matches
export function resize() {
  const w = Math.max(innerWidth, 1),
    h = Math.max(innerHeight, 1)
  const full = min(devicePixelRatio, 1.65, Math.sqrt((lite ? 1060000 : 2430000) / (w * h)))
  // A dense screen can show more than that, if the card turns out to have room.
  const more = lite || touch ? full : min(devicePixelRatio, 2, Math.sqrt(4200000 / (w * h)))
  pace.most = more > full * 1.05 ? more / full : 1
  const ratio = full * S.picture.scale * pace.scale
  // setPixelRatio calls setSize itself. Size the backing store just once,
  // and leave it intact on a settings change that kept the resolution.
  renderer.getSize(viewport)
  if (viewport.x !== w || viewport.y !== h || renderer.getPixelRatio() !== ratio)
    renderer.setDrawingBufferSize(w, h, ratio)
  cam.aspect = w / h
  cam.updateProjectionMatrix()
}

// Read the graphics setting again and size the picture to suit.
export function refit() {
  lite = S.picture.quality === 'light'
  resize()
}

export function startStage() {
  window.addEventListener('error', (e) => {
    if (!G.ready) fail(e.message || 'Could not start. Reload to retry.')
  })
  world.addEventListener('webglcontextlost', () => fail('Graphics paused. Reload to return to Bankside.'))
  scene = new T.Scene()
  cam = new T.PerspectiveCamera(55, 1, 0.044, 410)
  renderer = new T.WebGLRenderer({
    canvas: world,
    powerPreference: 'high-performance',
    antialias: true,
    alpha: false,
  })
  // Nearer things first, so that what they cover is not worked out and then
  // painted over. Within a band of distance things keep the order of their
  // materials, since changing from one to another costs time too.
  const band = (z) => (z < 8 ? 0 : z < 20 ? 1 : z < 45 ? 2 : z < 100 ? 3 : 4)
  renderer.setOpaqueSort((a, b) =>
    a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || band(a.z) - band(b.z) || a.material.id - b.material.id || a.z - b.z || a.id - b.id)
  const gl = renderer.getContext(), named = gl.getExtension('WEBGL_debug_renderer_info')
  judge(String(gl.getParameter(named ? named.UNMASKED_RENDERER_WEBGL : gl.RENDERER)), lite || touch)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  resize()
  window.addEventListener('resize', () => {
    resize()
    G.repaintBook = true
  })
}

// The sun, sky, weather and water, which every walk shares.
export function startSky() {
  draw = day(scene, renderer)
}

// What the sound of the street needs to know each moment.
export function startHearing() {
  const afloat = new T.Vector3()
  listen(() => {
    const p = G.ride ? G.will.root.getWorldPosition(afloat) : G.p
    const room = G.ride ? null : G.place.roomAt(p.x, p.z)
    return {
      district: G.district,
      entries: G.place.entries,
      roomAt: (x, z) => G.place.roomAt(x, z),
      hour: clock.hour(),
      day: clock.day(),
      book: G.writing?.active(),
      atDesk: G.writing?.atDesk(),
      progress: G.writing?.atDesk() ? G.writing.musicProgress() : 0,
      listening: G.thief?.listening,
      crowd() {
        let count = 0
        for (const s of G.town.onStreet) {
          if (!s.away && (s.x-p.x)**2 + (s.z-p.z)**2 < 100) count++
        }
        return count
      },
      p,
      yaw: G.yaw,
      t: G.t,
      period: G.period,
      weather: G.weather,
      ride: !!G.ride,
      room: room?.outside ? null : room?.key,
      deck: G.town.moves.floor() > 0.08,
      houseFire: G.houseFire,
      pressure: G.ready && !G.mode && !document.body.dataset.title && !G.writing?.active() ? vitality.pressure : 0,
      writing: G.mode === 'object' && !!G.focus?.writing,
    }
  }, params.has('check'))
}

// The rays behind the crow and the compass rose.
export function drawHud() {
  const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
  $('rays').innerHTML = repeat(
    27,
    (i) => '<use href="#fan" transform="rotate(' + (360 * i) / 27 + ' 52 47)"/>',
  )
  $('compass').innerHTML =
    '<circle r="29" fill="#1d19189c" stroke="#e4c586"/><circle r="26" fill="none" stroke="#e4c586" stroke-width=".6"/>' +
    repeat(
      32,
      (i) =>
        '<path stroke="#e6c080" d="M0 -26v' + (i % 2 ? 2 : 4) + '" transform="rotate(' + 11.25 * i + ')"/>',
    ) +
    repeat(
      8,
      (i) =>
        '<g transform="rotate(' +
        45 * i +
        ') scale(' +
        (i % 2 ? 0.55 : 1) +
        ')"><path fill="' +
        (i ? '#edd19b' : '#cd5537') +
        '" stroke="#fce6af" stroke-width=".7" d="M0 -27L5 0h-10Z"/><path fill="#402a24" d="M0 -26L4.65 0H0Z"/></g>',
    ) +
    '<text x="0" y="-32" font-size="14" text-anchor="middle" fill="#ffe7af">N</text>'
}
