import * as T from 'three'
import { streetArt } from './street-art.js'
import { setupStreet } from './street-ui.js'
import { meeting, tick, clamp, gestures, DT } from './encounter.js'
import { performer, pose } from './performance.js'
import { hang } from '../players/satchel.js'
import { notebook, readFrame, pack } from './memories.js'
import { foley } from './street-fx.js'
import { icon } from './icons.js'

const $ = (id) => document.getElementById(id)
const all = (s) => [...document.querySelectorAll(s)]
const pressed = (el, on) => el.setAttribute('aria-pressed', String(!!on))
const { hypot, min, max, cos, sin, abs } = Math
const label = (b, text) => {
  b.textContent = text
  return b
}

// Fit the bag after the last torso and arm adjustments, as in town.
function streetPose(f, s, marks) {
  const step = pose(f, s, marks)
  if (f.actor.satchel) hang(f.actor, DT, { ground: 0, hand: 0.8 * (f.body.pick || 0) })
  return step
}

export function createStreet({ toast, saveFile, choose, edit }) {
  setupStreet()
  const canvas = $('walkCanvas')
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(52, 1, 0.045, 250)
  const art = streetArt(scene),
    sound = foley()
  const keys = new Set(),
    aim = new T.Vector3()
  let active = false,
    paused = false,
    marks = false,
    rate = 1,
    prev = 0,
    acc = 0,
    mode = 'walk',
    light = 0,
    fast = true,
    side = 0
  let cast,
    who,
    other = 0,
    signature = '',
    sim,
    actors = [],
    seen,
    viewBook = false,
    rewind = null,
    waiting = null
  let yaw = 0,
    pitch = 0.181,
    radius = 3.75,
    drag,
    stickX = 0,
    stickZ = 0,
    sprint = false,
    shake = 0,
    heldNotice = 0
  let book = notebook(redrawBook, toast)

  const selected = () => cast[who]
  const short = (m) => gestures[m.kind][0]
  function resize() {
    if (!active) return
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (w < 1 || h < 1) return
    renderer.setPixelRatio(min(devicePixelRatio, 1.7, Math.sqrt(1740000 / w / h)))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  new ResizeObserver(resize).observe(canvas)
  function actorsMenu() {
    $('walker').replaceChildren(...cast.map((d, i) => new Option(d.name, String(i))))
    $('walker').value = who
    if (other === who) other = who === 0 ? 3 : 0
    $('other').replaceChildren(
      ...cast
        .map((d, i) => (i === who ? null : new Option(d.name + ' · ' + d.job, String(i))))
        .filter(Boolean),
    )
    $('other').value = other
    $('as').textContent = selected().name
  }
  function drawControls() {
    all('[data-rate]').forEach((b) => pressed(b, +b.dataset.rate === rate))
    all('[data-side]').forEach((b) => pressed(b, +b.dataset.side === side))
    all('[data-fast]').forEach((b) => pressed(b, +b.dataset.fast === +fast))
    pressed($('practice'), !viewBook)
    pressed($('book'), viewBook)
    pressed($('marks'), marks)
    pressed($('sprint'), sprint)
    $('drills').hidden = viewBook
    $('memoryPage').hidden = !viewBook
    $('hold').innerHTML = icon(paused ? 'play' : 'pause')
    $('hold').setAttribute('aria-label', paused ? 'Resume' : 'Pause')
    $('walkHints').hidden = !!rewind
    $('reel').hidden = !rewind
    $('laneView').classList.toggle('watching', !!rewind)
    $('laneView').classList.toggle('drill', !rewind && mode === 'bump')
    $('streetName').textContent = rewind ? short(rewind.m) : 'The Street'
    $('period').textContent = rewind
      ? rewind.solo
        ? selected().name + ' · Rehearsal'
        : rewind.m.cast[1].name + ' · Replay'
      : 'Bankside · 1593'
    $('exercise').querySelector('h3').textContent =
      mode === 'walk' ? 'Free walk' : mode === 'turn' ? 'Run & turn' : 'Bump test'
    $('instruction').textContent =
      mode === 'walk'
        ? 'Walk into the crowd. Press G to keep a reaction for your play.'
        : mode === 'turn'
          ? 'Watch the hem and the planted foot as ' + selected().name + ' stops and turns.'
          : 'Try the same approach on another passerby, or change the angle.'
    if (rewind) $('keep').hidden = true
  }
  function btn(name, fn, html) {
    const b = document.createElement('button')
    b.innerHTML = html
    b.title = name
    b.setAttribute('aria-label', name)
    b.onclick = () => {
      b.blur()
      fn()
    }
    return b
  }
  function noteRow(m, isSaved) {
    const el = document.createElement('div')
    el.className = isSaved ? 'entry' : 'event'
    const name = m.cast[1].name
    const replay = btn('Replay ' + name, () => play(m), icon('play') + (isSaved ? 'Replay' : ''))
    if (isSaved) {
      const heading = document.createElement('div')
      heading.className = 'noteTop'
      heading.append(
        label(document.createElement('small'), name + ' · ' + m.cast[1].job),
        btn(
          'Forget gesture',
          () => {
            book.remove(m)
            toast('Removed from notebook')
          },
          icon('x'),
        ),
      )
      const tools = document.createElement('div')
      tools.className = 'pair'
      tools.append(
        replay,
        btn('Cast ' + selected().name, () => play(m, true), icon('person') + 'Cast ' + selected().name),
      )
      el.append(
        heading,
        label(document.createElement('b'), short(m)),
        label(document.createElement('p'), gestures[m.kind][1]),
        tools,
      )
    } else {
      const info = document.createElement('div')
      info.append(
        label(document.createElement('b'), short(m)),
        label(document.createElement('span'), name + ' · ' + m.incoming.toFixed(1) + ' m/s'),
      )
      const take = btn(
        m.keeping ? 'Saved' : 'Keep gesture',
        () => book.collect(m),
        icon(m.keeping ? 'book' : 'quill'),
      )
      pressed(take, m.keeping)
      take.disabled = m.keeping
      el.append(info, replay, take)
    }
    return el
  }
  function redrawBook() {
    const m = book.latest
    $('total').textContent = book.saved.length
    $('entries').replaceChildren(...book.saved.map((item) => noteRow(item, true)))
    $('observed').replaceChildren(...book.history.map((item) => noteRow(item, false)))
    if (!book.saved.length)
      $('entries').append(
        label(document.createElement('p'), 'Use the quill after a bump to collect your first gesture.'),
      )
    $('exportBook').disabled = !book.saved.length
    if (!m)
      $('observed').append(
        label(document.createElement('p'), 'Bump into someone to see their reaction here.'),
      )
    $('replay').disabled = !m
    if (m && seen !== m) {
      seen = m
      heldNotice = sim.clock + 3.05
      $('caught').textContent = m.cast[1].name + ' · keep gesture'
      $('caption').textContent = short(m)
      $('keep').hidden = !!rewind || m.keeping
    }
    if (m?.keeping) $('keep').hidden = true
    if (waiting?.done) {
      const playNow = waiting
      waiting = null
      queueMicrotask(() => {
        if (active) play(playNow)
      })
    }
  }
  function resetView() {
    pitch = mode === 'walk' && !rewind ? 0.227 : 0.15
    if (rewind) {
      const { m, solo } = rewind
      const contact = min(m.first, m.frames.length - 1)
      const before = m.frames[max(0, contact - 10)]
      const [a, b] = m.frames[min(contact + 23, m.frames.length - 1)]
      const axis = Math.atan2(before[0][1] - before[1][1], before[0][2] - before[1][2])
      const cross = (b[1] - a[1]) * cos(axis) - (b[2] - a[2]) * sin(axis)
      yaw = solo ? m.frames[contact][1][3] + 0.28 : axis + (cross > 0 ? 1.02 : -1.02)
      radius = solo ? 2.99 : 3.39
    } else {
      // Choose the camera side before starting, so the actors separate
      // across the screen as they regain their footing.
      const arm = side || Math.sign(cos((sim.people[1]?.d.slot || 0) + 2))
      yaw = mode === 'walk' ? 0 : mode === 'turn' ? 0.707 : arm * 1.02
      radius = mode === 'walk' ? 3.755 : mode === 'turn' ? 3.49 : 3.54
    }
  }
  function playerInput() {
    const h = (...names) => (names.some((k) => keys.has(k)) ? 1 : 0)
    const x = h('KeyD', 'ArrowRight') - h('KeyA', 'ArrowLeft') + stickX
    const z = h('KeyS', 'ArrowDown') - h('KeyW', 'ArrowUp') + stickZ
    const f = (h('ShiftLeft', 'ShiftRight') || sprint ? 4.28 : 2.14) / max(1, hypot(x, z))
    return { x: (x * cos(yaw) + z * sin(yaw)) * f, z: (-x * sin(yaw) + z * cos(yaw)) * f }
  }
  function stepWorld() {
    tick(sim, playerInput(), art.blocks, (e) => {
      sound.hit(e)
      book.meet(sim, e)
    })
    for (const s of sim.people) {
      const f = actors[s.index]
      const down = streetPose(f, s, marks && !s.index)
      s.feet = f.body.feet
      if (down && s.speed > 0.25) {
        const p = sim.people[0],
          distance = hypot(p.x - s.x, p.z - s.z)
        if (distance < 4) sound.step(((s.index ? 0.29 : 1) * clamp(s.speed / 2, 0.45, 1.3)) / (1 + distance))
      }
    }
    book.record(sim.people)
    if (sim.clock > heldNotice) $('keep').hidden = true
  }
  function moveCamera(dt, snap = false) {
    const watched = rewind ? rewind.rows : sim.people
    const a = watched[0],
      b = watched[1]
    let x = a.x,
      z = a.z
    const following = mode === 'walk' && !rewind
    let y = ((following ? 1.02 : 0.947) * (a.d?.height || selected().height)) / 173
    if (b && (rewind || mode === 'bump')) y = (0.932 * max(b.d.height, a.d.height)) / 173
    if (b && (rewind || mode === 'bump')) {
      const mix = rewind ? 0.64 : 0.46
      x += (b.x - a.x) * mix
      z += (b.z - a.z) * mix
    }
    if (following) {
      const offset = clamp(2.7 - abs(x)) * 0.482 * min(1, camera.aspect)
      x += cos(yaw) * offset - sin(yaw) * 0.12
      z -= sin(yaw) * offset + cos(yaw) * 0.12
    }
    const f = snap ? 1 : 1 - Math.exp(-dt * (rewind ? 15 : mode === 'turn' ? 12 : 16))
    aim.x += (x - aim.x) * f
    aim.y += (y - aim.y) * f
    aim.z += (z - aim.z) * f
    let dist = radius
    if (b && (rewind || mode === 'bump')) {
      dist += max(0, (hypot(a.x - b.x, a.z - b.z) - 1.05) * 0.56)
    }
    if (camera.aspect < 1.05) dist *= min(1.34, 1.05 / camera.aspect)
    // Keep the lens inside the shop overhangs. During a side view,
    // recover the lost distance along the lane instead of zooming into feet.
    const skew = following ? 0.246 * clamp(2.7 - abs(x)) * min(1, camera.aspect) : 0
    const orbit = yaw + skew,
      span = dist * cos(pitch)
    const cx = clamp(aim.x + sin(orbit) * span, -2.365, 2.365)
    const lateral = cx - aim.x
    const inner = Math.sqrt(max(0, span * span - lateral * lateral))
    const dz = cos(orbit) * span
    const along = dz + (inner * Math.sign(dz) - dz) * clamp(abs(cos(orbit)) * 2.5)
    const cz = clamp(aim.z + along, -17.1, 16.52)
    const length = hypot(lateral, cz - aim.z)
    const k = rewind ? 0 : sim.kick
    shake += dt * 41
    camera.position.set(
      cx + k * sin(shake),
      max(0.24, aim.y + sin(pitch) * dist + max(0, 2.32 - length) + k * cos(shake)),
      cz,
    )
    camera.lookAt(aim)
    // A passing bystander should never fill the camera with the inside of
    // their head. Leave both principals visible during a staged meeting.
    if (following)
      for (let i = 1; i < actors.length; i++) {
        const s = sim.people[i]
        actors[i].actor.root.visible = hypot(s.x - cx, s.z - cz) > 0.62
      }
  }
  function render() {
    art.update(rewind ? rewind.rows[0].clock : sim.clock)
    renderer.render(scene, camera)
    $('busy').hidden = true
  }
  function begin(modeKey) {
    waiting = null
    if (rewind) leaveFilm()
    mode = modeKey
    keys.clear()
    paused = false
    book.reset()
    actors.forEach((f) => f.dispose())
    sim = meeting(cast, who, other, mode, side, fast)
    actors = sim.people.map((s) => performer(scene, s.d, s.carry))
    for (const s of sim.people) {
      s.dx = s.dz = 0
      streetPose(actors[s.index], s, marks && !s.index)
      s.feet = actors[s.index].body.feet
    }
    acc = 0
    prev = 0
    $('keep').hidden = true
    resetView()
    moveCamera(0, true)
    drawControls()
    redrawBook()
  }
  function leaveFilm() {
    if (!rewind) return
    rewind.performers.forEach((f) => f.dispose())
    rewind = null
    for (const s of sim.people) {
      const f = actors[s.index]
      f.actor.root.visible = f.shadow.visible = true
      f.soles.forEach((sole, i) => (sole.visible = marks && !s.index && f.body.feet.legs[i].planted))
    }
    paused = false
    acc = 0
    prev = 0
    resetView()
    moveCamera(0, true)
    drawControls()
  }
  function play(m, solo = false) {
    if (!m) return
    if (!m.done) {
      if (rewind) leaveFilm()
      waiting = m
      paused = false
      drawControls()
      toast('Finishing the recovery…')
      return
    }
    leaveFilm()
    waiting = null
    actors.forEach((f) => f.hide())
    rewind = {
      m,
      solo,
      pos: -1,
      performers: solo
        ? [performer(scene, selected(), m.carry)]
        : [performer(scene, m.cast[0]), performer(scene, m.cast[1], m.carry)],
    }
    keys.clear()
    paused = false
    prev = 0
    acc = 0
    $('scrub').max = m.frames.length - 1
    frameAt(0)
    resetView()
    moveCamera(0, true)
    drawControls()
  }
  function frameAt(position) {
    const film = rewind,
      { solo, m, performers } = film
    position = clamp(position, 0, m.frames.length - 1)
    if (position < film.pos) {
      for (const f of performers) {
        f.body = {}
        f.actor.bag = undefined
      }
      film.pos = -1
    }
    for (let i = film.pos + 1; i <= position; i++) {
      const pair = m.frames[i]
      film.rows = performers.map((f, j) => {
        const row = readFrame(pair[solo ? 1 : j])
        row.d = f.actor.profile
        streetPose(f, row, marks && (solo || j === 1))
        return row
      })
      if (i === m.first && position === i) sound.hit(m)
    }
    film.pos = position
    $('scrub').value = position
  }
  function advance() {
    if (!rewind) {
      stepWorld()
      return
    }
    if (rewind.pos >= rewind.m.frames.length - 1) {
      paused = true
      drawControls()
      return
    }
    frameAt(rewind.pos + 1)
  }
  function setPaused(value) {
    if (!value && rewind && rewind.pos >= rewind.m.frames.length - 1) frameAt(0)
    paused = value
    drawControls()
  }
  function frame(now) {
    if (!active) return
    const dt = prev ? min(0.12, (now - prev) / 1000) : 0
    prev = now
    if (!paused && !$('notes').open) {
      acc += dt * rate
      while (acc >= DT && !paused) {
        advance()
        acc -= DT
      }
    }
    moveCamera(dt)
    render()
    raf = requestAnimationFrame(frame)
  }
  let raf = 0
  function enter(roster, slot) {
    cast = roster
    who = slot
    actorsMenu()
    const key = JSON.stringify([roster, slot])
    const resume = active
    active = true
    if (signature !== key) {
      signature = key
      begin('walk')
    }
    if (!resume) {
      prev = 0
      resize()
      raf = requestAnimationFrame(frame)
    }
  }
  function leave() {
    if (!active) return
    book.flush()
    active = false
    keys.clear()
    stickX = stickZ = 0
    cancelAnimationFrame(raf)
  }
  function setBook(open) {
    viewBook = open
    $('directScroll').scrollTop = 0
    drawControls()
    redrawBook()
  }
  function changeMarks() {
    marks = !marks
    const figures = rewind?.performers || actors
    for (const [i, f] of figures.entries()) {
      const main = rewind ? rewind.solo || i === 1 : i === 0
      f.soles.forEach((s, j) => (s.visible = marks && main && f.body.feet.legs[j].planted))
    }
    drawControls()
  }
  $('walker').onchange = () => {
    choose(+$('walker').value)
    $('walker').blur()
  }
  $('other').onchange = () => {
    other = +$('other').value
    $('other').blur()
  }
  $('editActor').onclick = edit
  $('practice').onclick = () => setBook(false)
  $('book').onclick = () => setBook(true)
  $('keep').onclick = () => {
    if (!book.latest) return toast('Bump into someone first')
    book.collect()
    sound.write()
  }
  $('restart').onclick = () => begin('walk')
  $('crash').onclick = () => begin('bump')
  $('reverse').onclick = () => begin('turn')
  $('resetCamera').onclick = resetView
  $('marks').onclick = changeMarks
  $('replay').onclick = () => play(book.latest)
  $('hold').onclick = () => setPaused(!paused)
  $('step').onclick = () => {
    setPaused(true)
    advance()
    moveCamera(DT, true)
  }
  $('live').onclick = leaveFilm
  $('scrub').oninput = () => {
    setPaused(true)
    frameAt(+$('scrub').value)
    moveCamera(DT, true)
  }
  $('scrub').onchange = () => $('scrub').blur()
  $('ears').onclick = () => {
    try {
      const on = sound.toggle()
      $('ears').innerHTML = icon(on ? 'ear' : 'quiet')
      pressed($('ears'), on)
      sound.write()
    } catch {
      toast('Sound unavailable in this browser')
    }
  }
  $('hour').onclick = () => {
    light = (light + 1) % 3
    art.lighting(['day', 'gold', 'moon'][light])
    $('hour').innerHTML = icon(['sun', 'gold', 'moon'][light])
  }
  $('exportBook').onclick = () =>
    saveFile(
      new Blob([JSON.stringify(book.saved.map(pack))], { type: 'application/json' }),
      'Bankside-Gestures.json',
    )
  $('importBook').onclick = () => $('importData').click()
  $('importData').onchange = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    try {
      if (file.size > 12e6) throw Error()
      book.load(JSON.parse(await file.text()))
      toast('Gestures loaded')
    } catch {
      toast('Choose a gesture notebook saved in Street.')
    }
  }
  all('[data-fast]').forEach(
    (b) =>
      (b.onclick = () => {
        fast = !!+b.dataset.fast
        drawControls()
      }),
  )
  all('[data-side]').forEach(
    (b) =>
      (b.onclick = () => {
        side = +b.dataset.side
        drawControls()
      }),
  )
  all('[data-rate]').forEach(
    (b) =>
      (b.onclick = () => {
        rate = +b.dataset.rate
        setPaused(false)
      }),
  )
  $('sprint').onclick = () => {
    sprint = !sprint
    pressed($('sprint'), sprint)
  }
  const stick = $('stick')
  function moveStick(e) {
    const rect = stick.getBoundingClientRect(),
      x = e.clientX - rect.x - rect.width / 2,
      z = e.clientY - rect.y - rect.height / 2
    const scale = max(23, hypot(x, z))
    stickX = x / scale
    stickZ = z / scale
    stick.firstElementChild.style.transform = 'translate(' + stickX * 22 + 'px,' + stickZ * 22 + 'px)'
  }
  stick.onpointerdown = (e) => {
    stick.setPointerCapture(e.pointerId)
    moveStick(e)
  }
  stick.onpointermove = (e) => {
    if (stick.hasPointerCapture(e.pointerId)) moveStick(e)
  }
  stick.onlostpointercapture = () => {
    stickX = stickZ = 0
    stick.firstElementChild.style.transform = ''
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    drag = { x: e.clientX, y: e.clientY, yaw, pitch }
  }
  canvas.onpointermove = (e) => {
    if (!drag) return
    yaw = drag.yaw - (e.clientX - drag.x) * 0.0083
    pitch = clamp(drag.pitch + (e.clientY - drag.y) * 0.005, -0.21, 1.04)
  }
  canvas.onlostpointercapture = () => (drag = null)
  canvas.onwheel = (e) => {
    e.preventDefault()
    radius = clamp(radius + e.deltaY * 0.004, 1.25, 6.9)
  }
  window.addEventListener('blur', () => keys.clear())
  window.addEventListener('keyup', (e) => keys.delete(e.code))
  window.addEventListener('keydown', (e) => {
    if (
      !active ||
      $('notes').open ||
      e.metaKey ||
      e.altKey ||
      e.ctrlKey ||
      /SELECT|INPUT/.test(e.target.tagName)
    )
      return
    if (
      [
        'KeyA',
        'KeyD',
        'KeyW',
        'KeyS',
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'ShiftLeft',
        'ShiftRight',
      ].includes(e.code)
    ) {
      if (rewind && !e.code.startsWith('Shift')) leaveFilm()
      e.preventDefault()
      keys.add(e.code)
      return
    }
    if (e.repeat) return
    const hit = {
      Space: 'hold',
      KeyG: 'keep',
      KeyR: 'replay',
      KeyT: 'hour',
      KeyM: 'ears',
      Digit0: 'resetCamera',
      KeyX: 'restart',
      KeyB: 'crash',
      KeyP: 'marks',
      Period: 'step',
      Escape: 'live',
    }[e.code]
    if (hit) {
      e.preventDefault()
      if (hit === 'keep' && rewind) book.collect(rewind.m)
      else $(hit).click()
    }
  })
  function capture() {
    render()
    const c = document.createElement('canvas')
    c.width = canvas.width
    c.height = canvas.height
    c.getContext('2d').drawImage(canvas, 0, 0)
    return c
  }
  if (location.search.includes('check'))
    window.streetState = () => ({
      active,
      paused,
      rate,
      mode,
      frames: renderer.info.render.frame,
      draws: renderer.info.render.calls,
      tri: renderer.info.render.triangles,
      t: sim.clock,
      film: rewind?.pos,
      kept: book.saved.length,
      gestures: book.history.map((m) => m.kind),
      positions: sim.people.map((s) => [s.d.name, s.x, s.z, s.angle, s.speed]),
    })
  return { enter, leave, capture }
}
