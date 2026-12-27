import { acoustics, between, bus, footwork, voices } from './audio/foley.js'
import { clamp, floorAt, surroundings } from './audio/environment.js'
import { kick } from './places/dust.js'
import { ambience } from './audio/ambience.js'
import { musicians } from './audio/music.js'
import { materials } from './audio/materials.js'
import { callers, listener, crowd, cough, chuckle } from './audio/speech.js'
import { reading, closet } from './audio/reading.js'
import { S, settings } from './settings.js'
import { tunes } from './audio/tunes.js'
import { performance } from './audio/performance.js'
import { playhouse } from './audio/playhouse.js'
import { preferred } from './audio/encounters.js'
import { finishBuild } from './world/build.js'

const storage = 'sit-london-sound-v1'
const defaults = { music: 65, steps: 76, world: 68, speech: 70 }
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
const channels = {}, faders = {}
let material, world, voicesInTown, chatter, local, loading, hushUntil = 0
let gathered = 0, neighboursAt = 0, patronsAt = 0, quiet = false
let readings, veil
const libraries = ['footwork', 'instruments', 'consort', 'london', 'calls']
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

// What the street's sounds pass through, so that they can be muffled.
function curtain(ctx, out) {
  const input = ctx.createBiquadFilter(), gain = ctx.createGain()
  input.type = 'lowpass'
  input.Q.value = -1
  input.frequency.value = 20000
  input.connect(gain).connect(out)
  return {
    input,
    // 0 open, 1 drawn close.
    draw(k) {
      const t = ctx.currentTime
      input.frequency.setTargetAtTime(20000 * (1 - k) ** 2 + 620 * k, t, 0.22)
      gain.gain.setTargetAtTime(1 - 0.56 * k, t, 0.22)
    },
  }
}

// Making the instruments takes most of a second, so it is done in steps while
// the game loads (prepareSound), or all at once at the first key if it was not.
let making = null, asked = false
function* init() {
  ctx = new AudioContext()
  yield
  const limit = ctx.createDynamicsCompressor()
  limit.threshold.value = -4
  limit.knee.value = 4
  limit.ratio.value = 12
  limit.attack.value = 0.002
  limit.release.value = 0.13
  limit.connect(ctx.destination)
  master = bus(ctx, limit, 0)
  for (const k of Object.keys(levels)) {
    faders[k] = bus(ctx, k === 'speech' ? master : (veil ??= curtain(ctx, master)).input, levels[k] / 75)
    channels[k] = bus(ctx, faders[k], quiet ? 0 : 1)
  }
  noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 4.71), ctx.sampleRate)
  const v = noise.getChannelData(0)
  let prev = 0
  for (let i = 0; i < v.length; i++) {
    prev = 0.69 * prev + 0.31 * between(-1, 1)
    v[i] = prev
  }
  yield
  stage = acoustics(ctx, channels.steps)
  yield
  action = voices(ctx, samples, noise, stage.input)
  movement = footwork(ctx, action)
  world = voices(ctx, samples, noise, channels.world)
  material = materials(action, world)
  yield
  exterior = ambience(ctx, noise, channels.world, world)
  yield
  readings = reading(ctx, channels.speech, closet(ctx, channels.speech), scene)
  yield
  voicesInTown = callers(ctx, samples, channels.speech, scene, log, (line, actor) => readings.find(line, { who: actor }), readings, voicesOn)
  chatter = crowd(ctx, samples, channels.speech)
  yield
  score = musicians(ctx, channels.music, samples)
}
// The recordings are eight megabytes, so they wait until the street is there.
export function fetchSound() {
  if (score) loading ??= Object.fromEntries(libraries.map(k => [k, load(k)]))
}

// Everything but the playing, which waits for the player to do something.
export function* prepareSound() {
  if (muted || !window.AudioContext) return
  try {
    if (!making) yield* (making = init())
  } catch (e) {
    broken(e)
  }
}
// The player has pressed Begin or Continue. If the street is not there yet it
// is heard when it is seen.
export function wakeSound(ready) {
  asked = true
  if (ready && !muted && !enabled) start(true)
}
export function streetHeard() {
  if (asked) wakeSound(true)
  else fetchSound()
}
function broken(e) {
  console.warn('Could not start sound', e)
  ctx?.close?.().catch(() => {})
  ctx = making = score = null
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
  if (!on) {
    stopTune()
    voicesInTown?.stop()
  }
  if (on) {
    if (!window.AudioContext) return false
    try {
      finishBuild((making ??= init()))
      fetchSound()
    } catch (e) {
      broken(e)
      return false
    }
  }
  enabled = on
  if (ctx) respond()
  const button = document.getElementById('audio')
  if (!button) return enabled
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
        !/^(Key[WASDEFGJVTXBHUNLYIZ]|Enter|Arrow(Up|Down|Left|Right)|Shift(Left|Right)|Digit[0-9]|Space)$/.test(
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
      env: environment(scene()),
      performing: local?.id,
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
          : tunes.find(t => t.id === local?.id)?.title || score.state().title || 'Between songs'
  if (title.textContent !== status) title.textContent = status
  const button = document.getElementById('mixToggle')
  const label = enabled ? 'Mute' : 'Sound on'
  if (button.textContent !== label) button.textContent = label
}
export function mixerHTML() {
  const labels = { steps: 'Footsteps & actions', world: 'Surroundings', speech: 'Voices', music: 'Music' }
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
    '<label class="aloud"><input type="checkbox" id="mixVoices"' + (S.interface.voices ? ' checked' : '') + '> Spoken voices</label>' +
    '<div><button id="mixToggle"></button><span id="playing"></span><button id="nextAir">Next song</button></div>' +
    '<small>Listen to the singers in Cheapside or ride a wherry. Open <b>N → Tunes</b> to hear the air again or use it in a play.</small>' +
    '<small>The voices are synthetic: spoken lines made with Qwen3-TTS, street calls with Kokoro. Bass viol by <a href="https://www.orch-idea.org/datasets/" target="_blank" rel="noopener">Kristina Wolfe, Orchidea</a>, edited and retuned under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>.</small></fieldset>'
  )
}
export function wireMixer(panel) {
  title = panel.querySelector('#playing')
  nowPlaying()
  panel.querySelector('#mixToggle').onclick = toggleSound
  panel.querySelector('#mixVoices').onchange = (e) => {
    settings.set('interface.voices', e.target.checked)
    if (e.target.checked && !enabled) toggleSound()
    if (!e.target.checked) {
      stopReading()
      voicesInTown?.stop()
    }
  }
  panel.querySelector('#nextAir').onclick = () => {
    if (!enabled && !toggleSound()) return
    if (!levels.music) {
      const slide = panel.querySelector('[data-level="music"]')
      slide.value = defaults.music
      slide.oninput()
    }
    stopTune()
    score.skip()
    nowPlaying()
  }
  for (const slider of panel.querySelectorAll('[data-level]')) {
    slider.oninput = () => {
      const name = slider.dataset.level
      levels[name] = slider.valueAsNumber
      if (ctx) faders[name].gain.setTargetAtTime(levels[name] / 75, ctx.currentTime, 0.035)
      save()
      nowPlaying()
    }
  }
}
function environment(state) {
  const e = surroundings(state)
  e.tune = preferred(e, state)
  e.progress = state.progress
  return e
}

// Street performances, book previews and a company's rehearsal share one
// player. A late stop from an old cue must never cut off its successor.
export function stopTune() {
  local?.stop()
}
export function playTune(id, style = 'air', offset = 0, actor = null) {
  if (!active()) return () => {}
  stopTune()
  const channel = listener(ctx, channels.music, scene)
  if (actor) channel.follow(actor)
  const here = {
    id, style, channel, until: Infinity, actor,
    district: scene()?.district,
    stop() {
      if (local !== here) return
      channel.stop()
      local = null
      score.stopBallad()
    },
  }
  local = here
  function begin() {
    if (local !== here) return
    if (!active() || !samples.instruments) return here.stop()
    const length = performance(channel.input, samples, id, style, offset)
    if (!(length > 0)) return here.stop()
    here.until = ctx.currentTime + length
    score.ballad(length)
    log('tune', { id, style })
  }
  if (samples.instruments) begin()
  else loading.instruments.then(begin)
  return here.stop
}

// `side` runs from -1 to 1 across the stage.
export function stageCue(name, side = 0) {
  if (!active()) return
  if (name === 'cough') cough(action, .48, -.52)
  // Three or four people in a yard that is otherwise empty.
  if (name === 'laugh')
    for (const [after, loud, pan] of [[0, .34, -.5], [90, .27, .42], [230, .2, .1]])
      setTimeout(() => active() && chuckle(stage.input, samples, loud, pan), after)
  if (name === 'bow') {
    action.play('cloth', .33, .24, .91)
    action.play('timber', .15, .26, .81, .08)
  }
  if (name === 'page') action.play('page', .25, -.33)
  if (name === 'stumble') {
    action.play('wood', .41, -.23, .85)
    action.play('timber', .34, -.12, .91, .097)
  }
  if (name === 'step') action.play('wood', between(.17,.25), side || between(-.24,.24), between(.83,1.03))
  if (name === 'stamp') {
    action.play('wood', .5, side, .74)
    action.play('timber', .3, side, .7, .02)
  }
  if (name === 'knee') action.play('timber', .2, side, .84)
  if (name === 'knock') {
    action.play('wood', .55, side, 1.18)
    action.play('timber', .24, side, 1.25, .012)
  }
  if (name === 'door') action.play('door', .34, side, between(.92,1.06))
  if (name === 'cloth') action.play('cloth', .34, side, .8)
  if (name === 'coins') for (const t of [0, .07, .16]) action.play('clink', .17, side, between(1.05,1.4), t)
  if (name === 'clink') action.play('clink', .2, side, 1.1)
  if (name === 'blade') action.play('clink', .18, side, .72)
  if (name === 'set') action.play('wood', .22, side, 1.3)
  if (name === 'slap') action.play('leather', .5, side, 1.2)
  log('stage', { name })
}

export function sayLine(line, actor = null, rank = 4) {
  if (active() && !attended) voicesInTown.say(actor, line, rank)
}

// The recorded voices (audio/reading.js), when they are turned on.
export const voicesOn = () => !!S.interface.voices && !!ctx && active()
// Read a line aloud. `voice` names one of the cast, `who` is a person whose
// voice should be found; with neither it is Will thinking. Returns the
// seconds it will take, or 0 when it is not heard.
export function readAloud(line, { voice, who, close, channel = voice || who ? 'talk' : 'thought', gain = 1 } = {}) {
  if (!voicesOn()) return 0
  const id = readings.find(line, voice || who ? { voice, who } : { voice: 'will' })
  if (id) log('reading', { id })
  return readings.play(id, line, { close: close || (who ? { pan: 0 } : null), channel, gain })
}
// Fetch some lines before they are wanted. Each is [line, voice].
export function prepare(lines) {
  if (!voicesOn()) return Promise.resolve()
  return readings.ready.then(() => Promise.all(lines.map(([line, voice]) => {
    const id = readings.find(line, { voice })
    return id && readings.load(id)
  })))
}
export const stopReading = (channel) => readings?.stop(channel)
// Bend an ear to something: the rest of the street sinks behind it.
export function attend(on) {
  attended = !!on
  if (attended) voicesInTown?.stop()
  veil?.draw(on)
}
let attended = false

function people(state, e) {
  const t = ctx.currentTime
  if (local) {
    if (t > local.until) local = null
    else if (local.district !== state.district || state.pressure || (local.actor && state.book)) stopTune()
    else local.channel.update()
  }
  readings.tick()
  if (state.book) voicesInTown.stop()
  else voicesInTown.tick()
  if (t > neighboursAt) {
    neighboursAt = t + .45
    gathered = state.crowd?.() || 0
  }
  const inn = e.room === 'inn' || e.room === 'paulshead'
  const level = inn ? .124 : !e.room && !e.ride && gathered >= 4 ? Math.min(.138, gathered * .009) : 0
  const quiet = state.book || state.listening || t < hushUntil
  chatter(quiet ? 0 : level)
  if (t > patronsAt) {
    patronsAt = t + between(9, 22)
    if (t > 1 && !quiet && !local && e.trade === 'inn')
      chuckle(channels.speech, samples, .23 * e.tradeGain, inn ? between(-.75, .75) : e.tradePan)
  }
}

export function sound() {
  if (!active()) return
  const state = scene()
  const e = environment(state)
  people(state, e)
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
  if (name === 'hush' || name === 'warning') {
    stopTune()
    const t = ctx.currentTime
    // Leave space for Rose, then bring the street back under the chase.
    // Keep the music down until James has finished shouting.
    const warning = name === 'warning'
    hushUntil = t + (warning ? 2.8 : amount || 7)
    score.ballad(warning ? 7.1 : hushUntil - t)
    const gain = channels.world.gain
    gain.cancelScheduledValues(t)
    gain.setTargetAtTime(warning ? .31 : .11, t, .055)
    gain.setTargetAtTime(1, hushUntil, .44)
    log(name)
    return
  }
  if (name === 'voice') return sayLine(source.speech.line, source, source.speech.priority)
  if (name === 'song' || name === 'answer' || name === 'reckoning') {
    const verse = { song: 'ned', answer: 'rose', reckoning: 'reckoning' }[name]
    playTune('pawn', verse, 0, source)
    log(name)
    return
  }
  if (name === 'purse') {
    action.play('leather', amount * .53, pan, between(1.08, 1.32))
    action.play('clink', amount * .44, pan, between(1.3, 1.63), .026)
    for (const f of [1780, 2270, 3680])
      action.hit(f, f - 3, amount * .081, between(.109,.198), pan, between(0,.078))
    log(name, { pan })
    return
  }
  if (material(name, amount, pan, source, env)) {
    log(name, { pan, surface: source?.surface })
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
  if (name === 'bump') action.play('cloth', amount * 0.33, pan)
  if (name === 'paper') action.play('page', amount * 0.29, pan)
  if (['wheel', 'hen', 'crow', 'goose', 'hiss', 'grunt', 'low'].includes(name)) amount *= 0.55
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
  } else if (name === 'wheel') {
    // Iron tyres grinding and knocking over the cobbles.
    play(600, 300, 0.07, 0.3, 0, 'noise', 1.2)
    for (let i = 0; i < 3; i++) play(between(120, 170), 80, 0.035, 0.05, i * between(0.06, 0.12))
  } else if (name === 'hen') {
    for (let i = 0; i < 4; i++) play(between(780, 950), between(600, 700), 0.035, 0.07, i * 0.11, 'triangle')
    play(1100, 620, 0.03, 0.26, 0.46, 'triangle')
  } else if (name === 'crow') {
    // A cock: two short notes, a longer one, and the last held and let fall.
    for (const [f, to, len, delay] of [[430, 620, 0.2, 0], [690, 640, 0.15, 0.26], [720, 900, 0.32, 0.46], [960, 830, 0.5, 0.82], [830, 440, 0.55, 1.26]]) {
      play(f, to, 0.05, len, delay, 'sawtooth')
      play(f * 2, to * 2, 0.045, len, delay, 'triangle')
      play(f * 3.1, to * 3.1, 0.09, len, delay, 'noise', 7)
    }
  } else if (name === 'goose') {
    for (const t of [0, 0.24]) {
      play(between(420, 470), 360, 0.05, 0.18, t, 'sawtooth')
      play(1300, 900, 0.07, 0.16, t, 'noise', 5)
    }
  } else if (name === 'hiss') {
    // A swan or a gander warning someone off: breath, and a snort at the end.
    play(2600, 3300, 0.12, 0.62, 0, 'noise', 1.1)
    play(5200, 4300, 0.05, 0.5, 0.06, 'noise', 1.6)
    play(230, 170, 0.03, 0.16, 0.6, 'sawtooth')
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
  } else play(3120, 1397, 0.61, 0.28, 0, 'noise')
}

export function findTone() {
  return active() ? { ctx, output: channels.steps } : null
}

// Opening the Rose from London reuses its context and four faders. The
// standalone visit unlocks the same mixer on its first intentional input.
export function roseSound(signal) {
  let visit
  function transfer(inside) {
    quiet = inside
    if (!ctx) return
    for (const node of Object.values(channels)) {
      node.gain.cancelScheduledValues(ctx.currentTime)
      node.gain.setTargetAtTime(inside ? 0 : 1, ctx.currentTime, .06)
    }
  }
  function unlock(e) {
    if (e.code === 'KeyM' || e.metaKey || e.ctrlKey || e.altKey || muted || document.hidden) return
    if (!enabled) start(true)
    else if (ctx.state !== 'running') resume()
  }
  if (!scene) {
    for (const event of ['pointerdown', 'keydown', 'touchend'])
      window.addEventListener(event, unlock, { signal, capture: true, passive: true })
    document.addEventListener('visibilitychange', () => enabled && respond(), { signal })
  }
  stopTune()
  voicesInTown?.stop()
  transfer(true)
  signal.addEventListener('abort', () => {
    visit?.close()
    transfer(false)
  }, { once: true })
  return {
    tick(...args) {
      if (!active()) return
      visit ??= playhouse(ctx, samples, noise, faders)
      visit.update(...args)
    },
    status: () => muted ? 'Muted' : enabled ? 'Sound on' : 'Sound off',
    toggle: toggleSound,
  }
}
