// The canvas, scene, camera and renderer, the sky and light that draw each
// frame, and the drawings on the HUD.
import * as T from 'three'
import { day } from '../river.js'
import { listen } from '../sound.js'
import { S } from '../settings.js'
import { G, $, params, min } from './session.js'
import { governor } from '../world/budget.js'

export const world = $('world')
export let scene, cam, renderer, draw
export let lite = S.picture.quality === 'light'
// Holds the pace by drawing fewer pixels when frames run slow. The checks
// step time by hand and always draw at full scale.
export const pace = governor({ on: S.picture.steady && !params.has('check') })

function fail(s) {
  $('start').style.opacity = 1
  $('status').textContent = s
}

export function resize() {
  const w = innerWidth,
    h = innerHeight
  renderer.setPixelRatio(
    min(devicePixelRatio, 1.65, Math.sqrt((lite ? 1060000 : 2430000) / (w * h))) * S.picture.scale * pace.scale,
  )
  renderer.setSize(w, h, false)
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
  listen(
    () => ({
      district: G.district,
      p: G.p,
      yaw: G.yaw,
      t: G.t,
      period: G.period,
      weather: G.weather,
      ride: !!G.ride,
      room: G.place.roomAt(G.p.x, G.p.z)?.key,
      deck: G.city && G.city.moves.floor() > 0.08,
      writing: G.mode === 'object' && !!G.focus?.writing,
    }),
    params.has('check'),
  )
}

// The sunburst, the rays behind the title and the compass rose.
export function drawHud() {
  const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
  $('rays').innerHTML = repeat(27, (i) => '<use href="#fan" transform="rotate(' + (360 * i) / 27 + ' 52 47)"/>')
  $('sunburst').innerHTML = repeat(
    16,
    (i) => '<path d="M16 7V' + (i % 2 ? 4 : 1.8) + '" transform="rotate(' + i * 22.5 + ' 16 16)"/>',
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
