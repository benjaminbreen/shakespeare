import { acoustics, between, bus, footwork, voices } from './audio/foley.js'
import { clamp, floorAt, surroundings } from './audio/environment.js'
import { kick } from './places/dust.js'
import { ambience } from './audio/ambience.js'
import { musicians } from './audio/music.js'
import { play as pluck } from './audio/instruments.js'

const storage = 'sit-london-sound-v1'
const defaults = { music: 65, steps: 76, world: 68 }
const levels = { ...defaults }
let muted = false
try {
  const saved = JSON.parse(localStorage.getItem(storage))
  muted = saved?.muted === true
  for (const k of Object.keys(levels)) {
    if (Number.isFinite(saved?.[k])) levels[k] = Math.max(0, Math.min(100, saved[k]))
  }
} catch {}
function save() {
  try {
    localStorage.setItem(storage, JSON.stringify({ ...levels, muted }))
  } catch {}
}

const samples = {}
const channels = {}
let ctx,
  master,
  stage,
  score,
  movement,
  exterior,
  action,
  noise,
  enabled = false,
  stopTimer
let scene, last, capture, title
function active() {
  return enabled && !document.hidden
}
async function load(name) {
  try {
    const file = name + '.mp3'
    const url = window.art?.[file] || '/art/' + file
    const r = await fetch(url)
    if (!r.ok) throw Error(r.statusText)
    samples[name] = await ctx.decodeAudioData(await r.arrayBuffer())
  } catch (err) {
    console.warn('Could not load ' + name, err)
    samples[name] = null
  }
}

function init() {
  ctx = new AudioContext()
  const limit = ctx.createDynamicsCompressor()
  limit.threshold.value = -4
  limit.knee.value = 4
  limit.ratio.value = 12
  limit.attack.value = 0.002
  limit.release.value = 0.13
  limit.connect(ctx.destination)
  master = bus(ctx, limit, 0)
  for (const k of Object.keys(levels)) channels[k] = bus(ctx, master, levels[k] / 75)
  noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 4.71), ctx.sampleRate)
  const v = noise.getChannelData(0)
  let prev = 0
  for (let i = 0; i < v.length; i++) {
    prev = 0.69 * prev + 0.31 * between(-1, 1)
    v[i] = prev
  }
  stage = acoustics(ctx, channels.steps)
  action = voices(ctx, samples, noise, stage.input)
  movement = footwork(ctx, action)
  exterior = ambience(ctx, noise, channels.world, voices(ctx, samples, noise, channels.world))
  score = musicians(ctx, channels.music, samples)
  load('footwork')
  load('instruments')
}

function resume() {
  if (ctx.state !== 'running') ctx.resume().catch(() => {})
}
function respond() {
  clearTimeout(stopTimer)
  if (active()) resume()
  master.gain.setTargetAtTime(active() ? 0.98 : 0, ctx.currentTime, 0.019)
  if (!active())
    stopTimer = setTimeout(() => {
      if (ctx.state === 'running' && !active()) ctx.suspend().catch(() => {})
    }, 125)
}
function start(on) {
  if (on && !ctx) {
    if (!window.AudioContext) return false
    try {
      init()
    } catch (e) {
      console.warn('Could not start sound', e)
      ctx?.close?.().catch(() => {})
      ctx = null
      return false
    }
  }
  enabled = on
  if (ctx) respond()
  const button = document.getElementById('audio')
  button.setAttribute('aria-pressed', String(enabled))
  button.title = enabled ? 'Mute (M) · Mixer in Guide (H)' : 'Sound on (M) · Mixer in Guide (H)'
  nowPlaying()
  return enabled
}
export function toggleSound() {
  muted = enabled
  save()
  return start(!enabled)
}
export function listen(readScene, debug = false) {
  scene = readScene
  // No sound before an intentional game input. M and the note icon
  // handle their own first gesture. A saved mute survives the next walk.
  function unlock(e) {
    if (muted || document.hidden || e.metaKey || e.ctrlKey || e.altKey) return
    if (
      e.type === 'keydown' &&
      (e.repeat ||
        !/^(Key[WASDEGJVTXBHUNLYIZ]|Enter|Arrow(Up|Down|Left|Right)|Shift(Left|Right)|Digit[0-9]|Space)$/.test(
          e.code,
        ))
    )
      return
    if (e.target.closest?.('#audio,#mixToggle')) return
    if (!enabled) start(true)
    else if (ctx.state !== 'running') resume()
  }
  for (const event of ['keydown', 'pointerdown', 'touchend'])
    window.addEventListener(event, unlock, { capture: true, passive: true })
  document.addEventListener('visibilitychange', () => {
    if (enabled) respond()
  })
  if (debug) {
    capture = []
    window.soundCheck = () => ({
      enabled,
      muted,
      levels: { ...levels },
      clock: ctx?.currentTime,
      context: ctx?.state,
      samples: Object.keys(samples).filter((k) => samples[k]),
      events: capture.slice(-128),
      env: surroundings(scene()),
      music: score?.state(),
    })
  }
}
function log(event, data = {}) {
  if (!capture) return
  if (capture.length > 128) capture.splice(0, 64)
  capture.push({ event, time: ctx.currentTime, ...data })
}
function nowPlaying() {
  if (!title?.isConnected) return
  const status = !enabled
    ? 'Sound off'
    : !levels.music
      ? 'Music off'
      : samples.instruments === null
        ? 'Instruments missing'
        : !samples.instruments
          ? 'Tuning up…'
          : score.state().title || 'Between songs'
  if (title.textContent !== status) title.textContent = status
  const button = document.getElementById('mixToggle')
  const label = enabled ? 'Mute' : 'Sound on'
  if (button.textContent !== label) button.textContent = label
}
export function mixerHTML() {
  const labels = { steps: 'Footsteps & actions', world: 'Surroundings', music: 'Music' }
  return (
    '<fieldset class="mix"><legend>Sound</legend>' +
    Object.entries(labels)
      .map(
        ([key, label]) =>
          '<label>' +
          label +
          '<input type="range" min="0" max="100" value="' +
          levels[key] +
          '" data-level="' +
          key +
          '"></label>',
      )
      .join('') +
    '<div><button id="mixToggle"></button><span id="playing"></span><button id="nextAir">Next song</button></div></fieldset>'
  )
}
export function wireMixer(panel) {
  title = panel.querySelector('#playing')
  nowPlaying()
  panel.querySelector('#mixToggle').onclick = toggleSound
  panel.querySelector('#nextAir').onclick = () => {
    if (!enabled && !toggleSound()) return
    if (!levels.music) {
      const slide = panel.querySelector('[data-level="music"]')
      slide.value = defaults.music
      slide.oninput()
    }
    score.skip()
    nowPlaying()
  }
  for (const slider of panel.querySelectorAll('[data-level]')) {
    slider.oninput = () => {
      const name = slider.dataset.level
      levels[name] = slider.valueAsNumber
      if (ctx) channels[name].gain.setTargetAtTime(levels[name] / 75, ctx.currentTime, 0.035)
      save()
      nowPlaying()
    }
  }
}
export function sound() {
  if (!active()) return
  const state = scene()
  const e = surroundings(state)
  stage.update(e)
  if (last && e.id === last.id && !!last.room !== !!e.room) {
    if (e.id === 'helen') action.play('door', 0.31, -0.21, between(0.86, 1.04))
    else action.play('wood', 0.165, 0.21, 0.65)
    log('threshold')
  }
  if (last && e.writing !== last.writing) {
    action.play('page', 0.22, 0.22)
    action.play('wood', 0.22, -0.23, 0.68)
  }
  last = e
  exterior(e)
  score.tick(e, state.pressure)
  nowPlaying()
}

export function footfall(event, s, side, point) {
  // Dust and splashes are drawn whether or not sound is on.
  if (scene) kick(event, s, point, scene())
  if (!active()) return
  if (
    event === 'step' &&
    (s.freeFeet || s.motion?.air || s.motion?.climb || s.motion?.skid || s.motion?.squat || s.speed < 0.16)
  )
    return
  const state = scene()
  if (state.ride) return
  const e = surroundings(state)
  const surface = point ? floorAt(state.district, e.room, point.x, point.z, e.deck) : e.surface
  const sign = side || s.motion?.side || 1
  stage.update(e)
  if (movement(event, e, surface, s.speed, sign, (s.motion?.impact || 1) + (s.carryingBarrel ? 0.13 : 0))) {
    log(event, { surface, side: sign, speed: s.speed, arch: e.arch, wet: e.rain && !e.room })
  }
}
export function deskNoise(name) {
  if (!active()) return
  if (name === 'dip') action.play('clink', 0.108, 0.3, 0.88)
  if (name === 'quill') action.play('quill', 0.17, 0.12, between(0.88, 1.21))
  if (name === 'cross') action.play('quill', 0.25, 0.24, 1.55)
  if (name === 'page') action.play('page', 0.23, -0.23)
  if (name === 'pump') {
    action.play('door', 0.33, 0.15, 0.84)
    action.play('river', 0.31, 0.04, 1.2, 0.35)
    action.play('drop', 0.24, 0.1, 0.87, 1.46)
  }
  log(name)
}

// Signals from nearby people, trades, animals and props.
export function streetSound(name, amount, pan, source) {
  if (name === 'step' && scene) kick(name, source, source, scene())
  if (!active()) return
  const env = last || surroundings(scene())
  if (name === 'step') {
    const { district } = scene()
    const key = district?.roomAt(source.x, source.z)?.key
    const material = floorAt(district, key, source.x, source.z, false)
    // A lifted barrel or broom reports a step with no speed of its own.
    movement(name, env, material, source.speed || 0, 1, 1, amount * (env.room ? 0.108 : 0.29), pan)
    return
  }
  const effect = ['bump', 'wood', 'hurl', 'swish', 'paper', 'coin', 'whistle', 'cask', 'crate', 'thud'].includes(name)
  const mix = effect ? stage.input : channels.world
  amount *= effect ? 0.91 : env.room ? 0.29 : 0.84
  if (name === 'swim') return action.play('splash', amount, pan, between(0.7, 0.94))
  // Water in his shoes, and what he wrings out of his clothes.
  if (name === 'squelch') return action.play('splash', amount * 0.26, pan, between(1.35, 1.7))
  if (name === 'wring') return action.play('drop', amount * 0.5, pan, between(0.8, 1.15))
  // The satchel coming down on his hip, and its buckle.
  if (name === 'satchel') {
    action.play('cloth', amount * 0.3, pan, between(0.72, 0.86))
    if (amount > 0.4) action.play('clink', amount * 0.05, pan, between(1.5, 1.8))
    return
  }
  if (name === 'latch') return action.play('door', 0.4, pan, between(0.91, 1.08))
  if (name === 'cup') return action.play('clink', amount * 0.58, pan, between(1.03, 1.19))
  if (name === 'bump') action.play('cloth', amount * 0.33, pan)
  if (name === 'paper') action.play('page', amount * 0.29, pan)
  if (name === 'song') score.ballad()
  if (['hoof', 'wheel', 'snort', 'hen', 'goose', 'grunt', 'low', 'bleat'].includes(name)) amount *= 0.55
  log(name)
  if (name === 'cask') {
    // Larger casks sound lower. The hoop rings briefly on a hard knock.
    const size = clamp(((source?.r ?? 0.35) - 0.23) / 0.25)
    const pitch = (1.11 - 0.48 * size) * between(0.96, 1.04)
    action.play('wood', amount * 0.37, pan, pitch)
    action.hit(158 * pitch, 133 * pitch, amount * 0.17, 0.23, pan)
    action.hit(397 * pitch, 367 * pitch, amount * 0.07, 0.125, pan)
    action.hit(1240 * pitch, 1225 * pitch, amount ** 2 * 0.027, 0.29, pan, 0.009)
    return
  }
  if (name === 'crate') {
    // A short clack followed by the boards knocking together.
    const pitch = between(0.95, 1.1)
    action.play('wood', amount * 0.4, pan, pitch)
    action.hit(295 * pitch, 201 * pitch, amount * 0.12, 0.099, pan)
    action.hit(2040, 530, amount * 0.43, 0.116, pan, 0, 1.3)
    action.hit(409 * pitch, 305 * pitch, amount * 0.078, 0.08, pan, between(0.027, 0.046))
    return
  }
  if (name === 'thud') {
    action.play('cloth', amount * 0.38, pan, between(0.8, 1.03))
    action.hit(114, 49, amount * 0.18, 0.163, pan)
    action.hit(690, 170, amount * 0.44, 0.15, pan, 0.003, 0.86)
    return
  }
  const bus = ctx.createStereoPanner()
  bus.pan.value = pan
  bus.connect(mix)
  const start = ctx.currentTime
  function play(f, to, amp, len, delay = 0, shape = 'sine', q = 2) {
    const at = start + delay
    const noiseHit = shape === 'noise',
      s = noiseHit ? ctx.createBufferSource() : ctx.createOscillator(),
      e = ctx.createGain()
    if (noiseHit) {
      s.buffer = noise
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.Q.value = q
      filter.frequency.setValueAtTime(f, at)
      filter.frequency.exponentialRampToValueAtTime(to, at + len)
      s.connect(filter).connect(e)
    } else {
      s.type = shape
      s.frequency.setValueAtTime(f, at)
      s.frequency.exponentialRampToValueAtTime(to, at + len)
      s.connect(e)
    }
    e.gain.setValueAtTime(0.0001, at)
    e.gain.exponentialRampToValueAtTime(maxGain(amp * amount), at + minAttack(len))
    e.gain.exponentialRampToValueAtTime(0.0001, at + len)
    e.connect(bus)
    s.start(at, noiseHit ? Math.random() * 1.2 : 0)
    s.stop(at + len + 0.01)
  }
  const minAttack = (n) => Math.min(0.044, n * 0.17),
    maxGain = (g) => Math.max(0.00011, g)
  if (name === 'wood') {
    play(105, 75, 0.14, 0.19)
    play(303, 207, 0.088, 0.135)
    play(1750, 339, 0.44, 0.18, 0, 'noise')
    play(482, 433, 0.023, 0.32, 0.02)
  } else if (name === 'swish' || name === 'hurl') {
    play(410, 1830, 0.29, 0.16, 0, 'noise', 0.69)
    play(1950, 298, 0.48, 0.23, 0.088, 'noise', 0.76)
    if (name === 'hurl') play(184, 92, 0.108, 0.26, 0.09)
  } else if (name === 'paper') {
    for (let k = 0; k < 7; k++) play(1120 + k * 203, 4900 - k * 241, 0.36, 0.21, k * 0.18, 'noise', 0.92)
  } else if (name === 'water') {
    play(350, 223, 0.12, 0.41, 0, 'noise', 0.67)
    for (let i = 0; i < 5; i++) play(560 + i * 79, 993 + i * 121, 0.019, 0.078, i * 0.081)
  } else if (name === 'hammer') {
    for (const delay of [0, 0.24, 0.55]) {
      play(395, 88, 0.035, 0.083, delay)
      for (const f of [785, 1288, 1780, 2482]) play(f, f - 11, 0.044, 0.32, delay)
    }
  } else if (name === 'yard') {
    for (const f of [124, 248, 296, 471, 708, 950]) play(f, f - 0.7, (0.093 * 155) / f, 4.6, 0)
    play(506, 230, 0.15, 0.1, 0, 'noise')
  } else if (name === 'song') {
    const song = [
      293.66, 392, 440, 523.25, 493.88, 392, 440, 392, 329.63, 293.66, 0, 293.66, 329.63, 392, 440, 493.88,
      523.25, 587.33, 523.25, 440, 392, 0, 392, 440, 523.25, 440, 392, 329.63, 293.66, 261.63, 293.66,
    ]
    song.forEach((v, i) => {
      if (v === 0) return
      const t = 0.35 * i
      if (samples.instruments) {
        pluck(
          bus,
          samples,
          i < 11 ? 'harp' : 'zither',
          Math.round(69 + 12 * Math.log2(v / 440)),
          start + t,
          1.19,
          amount * 0.35,
          0,
        )
        if (i % 4 === 0) pluck(bus, samples, 'harp', i % 8 ? 55 : 50, start + t, 1.62, amount * 0.34, -0.1)
        return
      }
      for (let h = 1; h <= 4; h++) play(v * h, v * h * 0.997, 0.135 / h, 0.87 / Math.sqrt(h), t)
      if (i % 4 === 0) play(i % 8 ? 196 : 146.83, i % 8 ? 195.7 : 146.65, 0.114, 1.42, t)
    })
  } else if (name === 'coin') {
    for (let j = 0; j < 4; j++) play(927 + j * 536, 926 + j * 536, 0.061, 0.47, j * 0.067)
  } else if (name === 'whistle') {
    play(1270, 2060, 0.28, 0.197)
    play(1800, 1288, 0.26, 0.28, 0.165)
    play(1381, 1907, 0.12, 0.225, 0.368)
  } else if (name === 'bump') {
    play(127, 66, 0.19, 0.17)
    play(1465, 487, 0.73, 0.21, 0, 'noise')
  } else if (name === 'flurry') {
    for (let i = 0; i < 12; i++) play(1720, 328, 0.29, 0.21, i * 0.083, 'noise')
  } else if (name === 'bark') {
    for (const t of [0, 0.206]) {
      play(392, 118, 0.13, 0.193, t, 'triangle')
      play(865, 306, 0.61, 0.179, t, 'noise', 3)
    }
  } else if (name === 'hoof') {
    // An iron-shod hoof on stone: a dull knock with a short ring of the shoe.
    const k = between(0.88, 1.14)
    play(190 * k, 92 * k, 0.07, 0.07)
    play(2400 * k, 900 * k, 0.11, 0.05, 0, 'noise', 3)
    play(1530 * k, 1500 * k, 0.012, 0.09, 0.004, 'triangle')
  } else if (name === 'wheel') {
    // Iron tyres grinding and knocking over the cobbles.
    play(600, 300, 0.07, 0.3, 0, 'noise', 1.2)
    for (let i = 0; i < 3; i++) play(between(120, 170), 80, 0.035, 0.05, i * between(0.06, 0.12))
  } else if (name === 'snort') {
    play(520, 260, 0.12, 0.55, 0, 'noise', 0.9)
    play(240, 180, 0.08, 0.22, 0.1, 'noise', 4)
  } else if (name === 'hen') {
    for (let i = 0; i < 4; i++) play(between(780, 950), between(600, 700), 0.035, 0.07, i * 0.11, 'triangle')
    play(1100, 620, 0.03, 0.26, 0.46, 'triangle')
  } else if (name === 'goose') {
    for (const t of [0, 0.24]) {
      play(between(420, 470), 360, 0.05, 0.18, t, 'sawtooth')
      play(1300, 900, 0.07, 0.16, t, 'noise', 5)
    }
  } else if (name === 'grunt') {
    for (const t of [0, between(0.18, 0.3)]) {
      play(between(95, 120), 70, 0.07, 0.16, t, 'sawtooth')
      play(420, 260, 0.06, 0.14, t, 'noise', 2)
    }
  } else if (name === 'low') {
    // A cow's low: a long falling note, rough at the start.
    const k = between(0.9, 1.15)
    play(150 * k, 105 * k, 0.09, 1.1, 0, 'sawtooth')
    play(300 * k, 210 * k, 0.03, 0.9, 0.05, 'triangle')
    play(700, 400, 0.04, 0.3, 0, 'noise', 2)
  } else if (name === 'bleat') {
    // A sheep's bleat: a wavering nasal note.
    const k = between(0.9, 1.2)
    for (let i = 0; i < 4; i++) play(330 * k, 300 * k, 0.05, 0.11, i * 0.09, 'sawtooth')
    play(1200 * k, 900 * k, 0.02, 0.4, 0, 'noise', 4)
  } else play(3120, 1397, 0.61, 0.28, 0, 'noise')
}

export function findTone() {
  return active() ? { ctx, output: channels.steps } : null
}
