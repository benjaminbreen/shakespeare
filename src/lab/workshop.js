import * as T from 'three'
import { icon } from './icons.js'
import { worker } from './work-pose.js'
import { chamber } from './chamber.js'
import { furniture } from './joinery.js'
import { writing, initial } from './desk.js'
import { trades as art } from './trades-arts.js'
import { trades as food } from './trades-food.js'
import { display, captions } from './work-display.js'
import { ambience } from './work-audio.js'

const $ = (id) => document.getElementById(id)
const all = (s) => Array.from(document.querySelectorAll(s))
const tradeIds = [
  'write',
  'sew',
  'potter',
  'bind',
  'baker',
  'print',
  'herbal',
  'paint',
  'inn',
  'weigh',
  'pastry',
]
const players = [2, 4, 3, 9, 8, 0, 5, 12, 6, 10, 1]
const trades = tradeIds.map((id) => [writing, ...art, ...food].find((job) => job.id === id))
const { PI, min, max, sin, cos, hypot, atan2, asin } = Math
const pressed = (b, on) => b.setAttribute('aria-pressed', String(!!on))
const pad = (n) => String(n).padStart(2, '0')
const stamp = (t) => pad(Math.floor(t / 60)) + ':' + pad(Math.floor(t % 60))
const cap = (x, a, b) => max(a, min(x, b))
const storage = 'sit-workshop-cues-1'
const valid = (s) => typeof s === 'string' && /^[a-zA-Z .,?!'\-;:]{1,32}$/.test(s) && /[a-zA-Z]/.test(s)
function dispose(g) {
  const mats = new Set(),
    textures = new Set()
  g.traverse((o) => {
    o.geometry?.dispose()
    o.skeleton?.dispose()
    for (const m of [o.material].flat())
      if (m) {
        mats.add(m)
        if (m.map) textures.add(m.map)
      }
  })
  for (const m of mats) m.dispose()
  for (const tx of textures) tx.dispose()
  g.removeFromParent()
}
export function createWorkshop({ toast, saveFile, selectActor, edit }) {
  display()
  const surface = $('work3d'),
    renderer = new T.WebGLRenderer({ canvas: surface, antialias: true, powerPreference: 'high-performance' })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(39, 1, 0.008, 140)
  const room = chamber(scene),
    sound = ambience()
  let station = 0,
    work = trades[0],
    cast,
    person = 2,
    cache,
    stage,
    figure,
    sample
  let time = 0,
    speed = 1,
    running = true,
    repeat = false,
    active = false,
    last = 0,
    handle = 0,
    light = 0
  let yaw,
    pitch,
    radius,
    view = 'room',
    look = new T.Vector3(),
    drag
  let fixed = false,
    beat = -1,
    tab = 'cues',
    lines = initial.slice(),
    entries = [],
    until = 0,
    focusCue = null
  let maxError = 0,
    pose = null,
    scale = 1,
    Y = 0.76,
    dirty = true
  const paper = $('ink').getContext('2d')
  try {
    const saved = JSON.parse(localStorage.getItem(storage))
    if (Array.isArray(saved?.lines) && saved.lines.length === 2 && saved.lines.every(valid))
      lines = saved.lines
    if (Array.isArray(saved?.entries))
      entries = saved.entries.filter(
        (a) =>
          Number.isInteger(a?.job) &&
          Number.isInteger(a.at) &&
          Array.isArray(a.lines) &&
          trades[a.job]?.beats[a.at] &&
          Number.isInteger(a.person) &&
          a.person >= 0 &&
          a.person < 15 &&
          a.lines?.length === 2 &&
          a.lines.every(valid),
      )
  } catch {}
  function persist() {
    try {
      localStorage.setItem(storage, JSON.stringify({ entries, lines }))
    } catch {
      toast('Unable to save to this browser')
    }
  }
  function resize() {
    const w = surface.clientWidth,
      h = surface.clientHeight
    if (!active || w < 1 || h < 1) return
    dirty = true
    renderer.setPixelRatio(min(2, devicePixelRatio, Math.sqrt(3072000 / (w * h))))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  new ResizeObserver(resize).observe(surface)
  function setView(next) {
    dirty = true
    view = next
    const seat = work.seated
    const desk = work.id === 'write'
    const top = seat ? 1.24 : 1.64
    const level =
      Y +
      ({ potter: 0.292, weigh: 0.18, bind: 0.172, paint: 0.155, inn: 0.14, herbal: 0.111, sew: 0.1 }[
        work.id
      ] || 0.076)
    let target = [0.008, seat ? 0.928 : 1.164, 0.237],
      from = seat ? [-1.11, 1.515, 1.635] : [-1.34, 1.82, 1.76]
    if (next === 'hands') {
      target = [desk ? -0.075 : 0, desk ? Y + 0.128 : level, desk ? 0.459 : 0.404]
      from = desk ? [-0.56, 1.457, 0.94] : [-0.62, level + 0.658, 1.186]
    }
    if (next === 'detail') {
      const center =
        { sew: 0.42, paint: 0.424, bind: 0.467, print: 0.417, weigh: 0.447, inn: 0.442 }[work.id] || 0.477
      target = [0, desk ? Y + 0.001 : level, center]
      from = desk ? [0, 1.524, 0.465] : [0, level + 0.853, center - 0.011]
    }
    if (next === 'face') {
      target = [0, top - 0.042, 0.147]
      from = [-0.42, top + 0.065, 1.019]
    }
    look.set(...target)
    const dir = new T.Vector3(...from).sub(look)
    radius = dir.length()
    yaw = atan2(dir.x, dir.z)
    pitch = asin(dir.y / radius)
    all('[data-view]').forEach((b) => pressed(b, b.dataset.view === view))
  }
  function positionCamera() {
    let distance = radius
    if (camera.aspect < 1.05) distance *= min(1.32, 1.04 / camera.aspect)
    distance = min(distance, (3.08 / scale - look.y) / max(0.1, sin(pitch)))
    // Keep the overhead camera clear of wide brims on the skinned costume.
    // Hide only the head when it is between the camera and the tools.
    const above = pitch > 1.15 && view === 'detail'
    const head = figure.actor.head
    head.visible = !above
    head.scale.setScalar(above ? 0.00001 : 1)
    const h = cos(pitch) * distance
    camera.position
      .set(look.x + h * sin(yaw), look.y + distance * sin(pitch), look.z + h * cos(yaw))
      .multiplyScalar(scale)
    camera.position.x = cap(camera.position.x, -2.92, 2.92)
    camera.position.y = cap(camera.position.y, 0.34, 3.04)
    camera.position.z = cap(camera.position.z, -2.92, 2.92)
    camera.lookAt(look.x * scale, look.y * scale, look.z * scale)
  }
  function transport() {
    $('workPlay').innerHTML = icon(running ? 'pause' : 'play')
    $('workPlay').title = (running ? 'Pause' : 'Play') + ' (Space)'
    $('workPlay').setAttribute('aria-label', running ? 'Pause' : 'Play')
    pressed($('workRepeat'), repeat)
    pressed($('same'), fixed)
  }
  function panel(name) {
    tab = name
    all('[data-work]').forEach((b) => pressed(b, b.dataset.work === name))
    $('cuepanel').hidden = name !== 'cues'
    $('jobpanel').hidden = name !== 'jobs'
    $('keptpanel').hidden = name !== 'kept'
    $('workScroll').scrollTop = 0
  }
  function button(html, action, label) {
    const b = document.createElement('button')
    b.innerHTML = html
    b.onclick = () => {
      b.blur()
      action()
    }
    if (label) {
      b.title = label
      b.setAttribute('aria-label', label)
    }
    return b
  }
  function savedId(entry) {
    return [entry.job, entry.person, entry.at, entry.job === 0 ? entry.lines.join('/') : null].join(':')
  }
  function now() {
    return { person, job: station, at: beat, lines: lines.slice() }
  }
  function listSaved() {
    $('workCount').textContent = entries.length
    $('keptpanel').replaceChildren(
      ...entries.map((item, i) => {
        const d = document.createElement('div')
        d.className = 'savedWork'
        const task = trades[item.job],
          b = task.beats[item.at]
        const rehearse = (who) => {
          if (item.job === 0) lines = item.lines.slice()
          change(item.job, who)
          focusCue = item.at
          time = b[0]
          until = work.beats[item.at + 1]?.[0] || work.seconds
          repeat = true
          animate()
          transport()
        }
        d.append(
          button(
            '<small>' + cast[item.person].name + ' · ' + task.job + '</small><strong>' + b[1] + '</strong>',
            () => rehearse(item.person),
          ),
          button(
            icon('x'),
            () => {
              entries.splice(i, 1)
              persist()
              listSaved()
              highlight()
            },
            'Remove this cue',
          ),
          button(icon('play') + ' Rehearse as ' + cast[person].name, () => rehearse(person)),
        )
        return d
      }),
    )
    if (!entries.length)
      $('keptpanel').innerHTML =
        '<h3>Saved gestures</h3><p>Keep a movement with the quill beside its cue. Select a different actor here to see them repeat it.</p>'
  }
  function keep(i) {
    const item = { ...now(), at: i }
    const found = entries.findIndex((e) => savedId(e) === savedId(item))
    if (found >= 0) {
      entries.splice(found, 1)
      toast('Removed from Saved')
    } else {
      entries.unshift(item)
      toast('Kept · ' + work.beats[i][1])
    }
    persist()
    listSaved()
    highlight()
  }
  function highlight() {
    all('#cues .cue').forEach((row, i) => {
      const on = entries.some((item) => savedId(item) === savedId({ ...now(), at: i }))
      row.classList.toggle('on', i === beat)
      pressed(row.lastElementChild, on)
      row.lastElementChild.title = on ? 'Remove from Saved' : 'Keep gesture'
    })
    const on = entries.some((item) => savedId(item) === savedId(now()))
    $('markCue').innerHTML = icon(on ? 'book' : 'quill') + (on ? 'Saved' : 'Keep gesture')
    pressed($('markCue'), on)
    $('beatTitle').textContent = work.beats[beat]?.[1] || ''
  }
  function jump(i) {
    i = (i + work.beats.length) % work.beats.length
    until = 0
    focusCue = null
    time = work.beats[i][0]
    running = true
    animate()
    transport()
  }
  function setup() {
    $('castAs').replaceChildren(...cast.map((p, i) => new Option(p.name, i)))
    $('castAs').value = person
    $('workName').textContent =
      work.job === 'Playwright' ? cast[person].name + '’s desk' : 'The ' + work.job.toLowerCase()
    $('place').textContent = 'Workshop · ' + pad(station + 1) + ' / ' + trades.length
    $('tradeMenu').innerHTML = work.title + icon('down')
    document.querySelector('[data-view=detail]').textContent = station ? 'Above' : 'Page'
    $('jobpanel').replaceChildren(
      ...trades.map((item, i) => {
        const node = button(
          '<small>' +
            pad(i + 1) +
            '</small><span>' +
            item.title +
            '<em>' +
            item.job +
            '</em></span>' +
            icon(i === station ? 'quill' : 'right'),
          () => change(i),
        )
        pressed(node, i === station)
        return node
      }),
    )
    $('cues').replaceChildren(
      ...work.beats.map(([at, title], i) => {
        const row = document.createElement('div')
        row.className = 'cue'
        row.append(
          button('<span>' + stamp(at) + '</span>' + title, () => jump(i)),
          button(icon('quill'), () => keep(i), 'Keep ' + title),
        )
        return row
      }),
    )
    $('cutmarks').replaceChildren(
      ...work.beats.slice(1).map(([at]) => {
        const m = document.createElement('span')
        m.style.left = (at * 100) / work.seconds + '%'
        return m
      }),
    )
    $('draft').hidden = !!station
    $('workDescription').hidden = !station
    $('workDescription').querySelector('p').textContent = captions[work.id] || ''
    $('phases').max = work.seconds * 100
    transport()
    listSaved()
  }
  function change(i, who) {
    station = (i + trades.length) % trades.length
    work = trades[station]
    person = who ?? (fixed ? person : players[station])
    selectActor(person)
    if (stage) dispose(stage)
    stage = new T.Group()
    scene.add(stage)
    const d = cast[person]
    scale = d.height / 177.5
    stage.scale.setScalar(scale)
    Y = work.seated ? 0.76 : 0.9
    furniture(stage, Y, work.seated)
    figure = worker(stage, d, work.seated)
    sample = work.build(stage, Y, lines)
    time = 0
    last = 0
    beat = -1
    until = 0
    focusCue = null
    maxError = 0
    running = true
    repeat = !!station
    cache = JSON.stringify([cast, person])
    setup()
    panel('cues')
    setView(view)
    animate()
  }
  function animate() {
    dirty = true
    const i = work.beats.findLastIndex(([start]) => time >= start)
    if (i !== beat) {
      beat = i
      highlight()
    }
    pose = sample(time)
    maxError = max(maxError, figure.animate(time, pose))
    room.update(time)
    $('phases').value = Math.round(time * 100)
    $('phases').style.setProperty('--done', (time * 100) / work.seconds + '%')
    $('counter').textContent = stamp(time) + ' / ' + stamp(work.seconds)
    if (sample.page) paper.drawImage(sample.page, 0, 554, 900, 235, 0, 0, 666, 174)
  }
  function render() {
    positionCamera()
    renderer.render(scene, camera)
    dirty = false
    $('workBusy').hidden = true
  }
  function frame(at) {
    if (!active) return
    const dt = last ? min(0.13, (at - last) * 0.001) : 0
    last = at
    if (running && !$('notes').open && !$('lineEditor').open) {
      time += dt * speed
      if (time >= (until || work.seconds)) {
        if (repeat) time = (until ? work.beats[focusCue][0] : 0) + time - (until || work.seconds)
        else {
          time = until || work.seconds
          running = false
          transport()
        }
      }
      animate()
      sound.update(work.id, time, pose, beat, dt)
    }
    if (dirty) render()
    handle = requestAnimationFrame(frame)
  }
  function play() {
    if (time >= (until || work.seconds)) time = until ? work.beats[focusCue][0] : 0
    running = !running
    transport()
  }
  function seek(t) {
    running = false
    focusCue = null
    until = 0
    time = cap(t, 0, work.seconds)
    animate()
    transport()
  }
  function enter(roster, who) {
    const prev = active
    active = true
    cast = roster
    resize()
    if (JSON.stringify([roster, who]) !== cache) change(station, who)
    if (!prev) {
      last = 0
      handle = requestAnimationFrame(frame)
    }
  }
  function leave() {
    if (!active) return
    active = false
    cancelAnimationFrame(handle)
  }
  $('castAs').onchange = () => {
    const t = time,
      selected = +$('castAs').value,
      oldtab = tab,
      resume = running,
      loop = repeat
    change(station, selected)
    time = t
    running = resume
    repeat = loop
    animate()
    transport()
    panel(oldtab)
    $('castAs').blur()
  }
  $('editRole').onclick = edit
  $('same').onclick = () => {
    fixed = !fixed
    transport()
    toast(fixed ? 'Keep ' + cast[person].name + ' across trades' : 'Use the suggested cast')
  }
  $('tradeMenu').onclick = () => panel('jobs')
  $('prevTrade').onclick = () => change(station - 1)
  $('nextTrade').onclick = () => change(station + 1)
  $('workPlay').onclick = play
  $('workRepeat').onclick = () => {
    repeat = !repeat
    transport()
  }
  $('workStep').onclick = () => seek(time + 1 / 30)
  $('workSpeed').onchange = (e) => {
    speed = +e.target.value
    e.target.blur()
  }
  $('phases').oninput = (e) => seek(e.target.value / 100)
  $('phases').onchange = (e) => e.target.blur()
  $('fromStart').onclick = () => {
    focusCue = null
    until = 0
    time = 0
    running = true
    transport()
  }
  $('markCue').onclick = () => keep(beat)
  $('workTime').onclick = () => {
    dirty = true
    light = (light + 1) % 3
    room.lighting(['day', 'gold', 'moon'][light])
    $('workTime').innerHTML = icon(['sun', 'gold', 'moon'][light])
  }
  $('workHome').onclick = () => setView('room')
  $('workAudio').onclick = () => {
    try {
      const on = sound.toggle()
      $('workAudio').innerHTML = icon(on ? 'ear' : 'quiet')
      pressed($('workAudio'), on)
    } catch {
      toast('This browser cannot play sound.')
    }
  }
  for (const b of all('[data-work]')) b.onclick = () => panel(b.dataset.work)
  for (const b of all('[data-view]')) b.onclick = () => setView(b.dataset.view)
  $('leaf').onclick = () => setView('detail')
  $('keepPage').onclick = () => sample.page.toBlob((blob) => saveFile(blob, 'The King in his Shirt.png'))
  function populate(lines) {
    $('lineError').style.color = ''
    $('lineError').textContent = 'Up to 32 characters each. Use English letters and simple punctuation.'
    $('thought').value = lines[0]
    $('revision').value = lines[1]
  }
  $('workLines').onclick = () => {
    populate(lines)
    $('lineEditor').showModal()
  }
  $('noEdit').onclick = () => $('lineEditor').close()
  $('useOriginal').onclick = () => populate(initial)
  $('revise').onsubmit = (e) => {
    e.preventDefault()
    const pair = [$('thought').value, $('revision').value].map((s) => s.trim().replace(/[‘’]/g, "'"))
    if (!pair.every(valid)) {
      $('lineError').style.color = '#a3321e'
      $('lineError').textContent = 'Use letters A–Z and simple punctuation, up to 32 characters.'
      return
    }
    lines = pair
    persist()
    $('lineEditor').close()
    change(0, person)
  }
  surface.onpointerdown = (e) => {
    surface.setPointerCapture(e.pointerId)
    drag = { x: e.clientX, y: e.clientY, yaw, pitch }
  }
  surface.onpointermove = (e) => {
    if (!drag) return
    dirty = true
    yaw = drag.yaw - (e.clientX - drag.x) * 0.008
    pitch = cap(drag.pitch + (e.clientY - drag.y) * 0.005, -0.2, 1.559)
  }
  surface.onlostpointercapture = () => (drag = null)
  surface.onwheel = (e) => {
    e.preventDefault()
    dirty = true
    radius = cap(radius * Math.exp(e.deltaY * 0.0015), 0.31, 3.13)
  }
  window.addEventListener('keydown', (e) => {
    if (
      !active ||
      $('notes').open ||
      $('lineEditor').open ||
      e.metaKey ||
      e.altKey ||
      e.ctrlKey ||
      /INPUT|SELECT/.test(e.target.tagName)
    )
      return
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      e.preventDefault()
      jump(beat + (e.code === 'ArrowLeft' ? -1 : 1))
      return
    }
    const id = {
      Space: 'workPlay',
      Period: 'workStep',
      KeyT: 'workTime',
      KeyG: 'markCue',
      KeyR: 'fromStart',
      KeyM: 'workAudio',
      Digit0: 'workHome',
      KeyQ: 'prevTrade',
      KeyE: 'nextTrade',
    }[e.code]
    if (id) {
      e.preventDefault()
      $(id).click()
    }
  })
  function capture() {
    render()
    const c = document.createElement('canvas')
    c.width = surface.width
    c.height = surface.height
    c.getContext('2d').drawImage(surface, 0, 0)
    return c
  }
  if (location.search.includes('check'))
    window.workCheck = () => ({
      active,
      station,
      person,
      beat,
      time,
      view,
      running,
      maxError,
      pose,
      frames: renderer.info.render.frame,
      draws: renderer.info.render.calls,
    })
  return { enter, leave, capture }
}
