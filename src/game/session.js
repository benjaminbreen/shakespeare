// The state the parts of the game share, and the small helpers they all use.
// A value only one module needs stays in that module.
import * as T from 'three'
import { lastLayout } from '../cheap/save.js'
import { S } from '../settings.js'
import { clock } from '../world/clock.js'

export const $ = (id) => document.getElementById(id),
  { sin, cos, PI, atan2, hypot, abs, min, max } = Math
export const clamp = (x, l, h) => min(h, max(l, x)),
  damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt))
export const smoothstep = T.MathUtils.smoothstep
export const turn = (a, b, k, dt) => a + damp(0, atan2(sin(b - a), cos(b - a)), k, dt)
export const vec = (...args) => new T.Vector3(...args)
export const params = new URLSearchParams(location.search)

export const G = {
  // The view: the camera's turn and tilt, first person or not, how far the
  // player has zoomed and how far the camera actually stands, how far past
  // the farthest zoom the wheel has carried the camera up over the rooftops
  // (0 to 1, src/game/camera-styles.js), and whether the interface is hidden.
  yaw: 0,
  pitch: 0.093,
  first: false,
  zoom: S.camera.distance,
  boom: S.camera.distance,
  reach: 0,
  hidden: false,

  // The panel on show: its kind ('' when none), the person or thing it is
  // about, what E would do now, and a fixed camera set by a script or the
  // settings menu.
  mode: '',
  focus: null,
  target: null,
  // Which key is named on the screen: 'E', 'F' or '' (src/game/prompt.js).
  prompt: '',
  composition: null,

  // What Will is attending to: '' or 'look' or 'listen' (src/ideas/). The
  // street goes on round him while he stands still for it.
  sense: '',
  ideas: null,

  // The world: hour and weather (each 0 to 2), the street layout number,
  // the place Will is in, the City simulation (only in the City), the
  // townspeople cast here, and the City's street book.
  // The hour is read from the game's clock in src/world/clock.js: 0 from
  // the morning bell, 1 from the evening bell, 2 at night. Setting it holds
  // that light whatever the clock says, until time is spent or Will
  // sleeps. Setting null lets the light follow the clock again.
  get period() {
    return clock.period()
  },
  set period(value) {
    clock.hold(value)
  },
  weather: 0,
  seed: Math.max(1, Math.min(999999, parseInt(params.get('seed'), 10) || lastLayout())),
  // Bankside or a generated walk, as described in src/places/place.js.
  // Never null once the game has started.
  place: null,
  // The generated district from settlement(), or null on Bankside. It is
  // kept for the modules that are given it and test it for null: draw() in
  // river.js, listen() in sound.js, writing.frame(), writing.live() and
  // atHome(). New code should use place.
  district: null,
  // The City's street with its story and panel, only while Will is in the
  // City. Its people and Will run on the same town as every other place.
  city: null,
  // The people of the place Will is in, and Will among them (src/town/).
  // Every place has one.
  get town() {
    return this.place?.town
  },
  // Will's own record in that town: position, velocity, jumps and climbs.
  get walker() {
    return this.place?.town?.world.will
  },
  get props() {
    return this.place?.town?.props
  },
  bookOfCheap: null,

  // The player: Will's figure and position, his speed, the wherry ride
  // and which stairs the boat waits at, how hard the ferryman rows,
  // whether the camera is close on Will for a fitting, and his contact
  // shadow.
  will: null,
  p: null,
  moving: 0,
  ride: null,
  // A hired horse while Will sits it (src/game/riding.js), else null.
  mount: null,
  dock: 0,
  stroke: 0,
  inspecting: false,
  avatarShade: null,

  // Input: the keys held down, the touch stick, and a pointer drag in progress.
  keys: new Set(),
  stickX: 0,
  stickY: 0,
  drag: null,

  // Time: seconds of game time, and whether the first frames have been drawn.
  t: 0,
  ready: false,

  // What is known of Will's deeds and the search for him (src/game/trouble.js).
  trouble: null,

  // The writing system, once installed, and whether the open book needs
  // drawing again after the window changed size.
  writing: null,
  repaintBook: false,
}
