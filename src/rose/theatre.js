import * as T from 'three'
import { roseSound } from '../sound.js'
import measureCSV from '../../release/Rose measurements.csv?raw'
import { labels } from './pins.js'
import { footings } from './footings.js'
import { skyFragment } from '../sky.js'
import { rng, ripples } from '../motion.js'
import { seabirds } from '../creatures/flying.js'
import { makePerson } from '../players.js'
import { hang } from '../players/satchel.js'
import { contact } from '../inn.js'
import { survey, measures, tiers, ground, edge, contains, nearest, at, dist, col, deck, mix } from './plan.js'
import { galleries } from './galleries.js'
import { boards, earth } from './boards.js'
import { estate } from './estate.js'
import { company } from './company.js'
import { chart } from './chart.js'
import { icon } from '../lab/icons.js'
import { evidence, notes, book } from './evidence.js'
import { art } from './art.js'

// Builds the Rose inside root (a shadow root that already holds the markup
// and styles) and runs it until dispose(). figure is Will's appearance,
// light the starting lighting (0 day, 1 low sun, 2 cloud), leave() is called
// when the player asks to return to Bankside, and signal removes every
// listener this adds to window. stage.js is the way in; see the notes there.
export function theatre(root, { figure, light: hour = 0, leave, back = '#', signal }) {
  const $ = (id) => root.getElementById(id),
    { sin, cos, min, max, hypot, PI, atan2 } = Math
  const cap = (x, a, b) => max(a, min(x, b)),
    frame = $('scene'),
    leaf = $('leaf'),
    sheet = $('sheet')
  const vec = (...a) => new T.Vector3(...a),
    damp = (x, y, k) => x + (y - x) * k
  const on = { signal }
  addEventListener(
    'error',
    (e) => {
      $('loading').hidden = false
      $('loading').textContent = e.message
    },
    on,
  )
  const audio = roseSound(signal)
  const daybook = $('dates'),
    canvas = new T.WebGLRenderer({ canvas: frame, antialias: true, powerPreference: 'high-performance' })
  canvas.shadowMap.enabled = true
  canvas.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(62, 1, 0.035, 460)
  const sun = new T.DirectionalLight(0xffefd2, 3.48),
    amb = new T.HemisphereLight(0xe2eafa, 0xffbe92, 1.39)
  const bounce = new T.DirectionalLight(0xffe6c4, 1.03)
  bounce.position.set(-4, 5, 11)
  sun.target.position.set(0, 3, 1)
  sun.castShadow = true
  sun.shadow.mapSize.set(3072, 3072)
  Object.assign(sun.shadow.camera, { left: -17.5, right: 17.5, bottom: -18, top: 18, near: 0.2, far: 92 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = -0.00013
  sun.shadow.normalBias = 0.014
  sun.shadow.radius = 2.8
  scene.add(sun, sun.target, bounce, amb)
  scene.fog = new T.FogExp2(0xe7d4b5, 0.0104)
  const clouds = new T.TextureLoader().load(art('monsoon-clouds.webp'))
  clouds.wrapS = T.RepeatWrapping
  const val = (value) => ({ value }),
    u = {
      clouds: val(clouds),
      chop: val(ripples()),
      time: val(0),
      sunDir: val(vec()),
      grade: val(0),
      dusk: val(0),
      darkness: val(0),
      storm: val(0.051),
      mandovi: val(0),
    }
  const sky = new T.Mesh(
    new T.SphereGeometry(340, 40, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms: u,
      depthWrite: false,
      vertexShader:
        'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: skyFragment.replace(
        'gl_FragColor=vec4(col,1.);',
        'gl_FragColor=sRGBTransferEOTF(vec4(col,1.));\n#include <colorspace_fragment>',
      ),
    }),
  )
  sky.renderOrder = 4
  scene.add(sky)
  const birds = seabirds(scene)
  const R = rng(823),
    dust = new T.BufferGeometry()
  dust.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Array.from({ length: 980 }, () => [R() * 13 - 6.5, R() * 12, R() * 15 - 6]).flat(),
      3,
    ),
  )
  const motes = new T.Points(
    dust,
    new T.PointsMaterial({ size: 0.017, transparent: true, depthWrite: false, color: 0xffe1a7, opacity: 0.45 }),
  )
  scene.add(motes)
  const who = figure
  const will = makePerson(who?.kind || 'will', who?.slot ?? 36, who, true),
    shade = contact(scene)
  scene.add(will.root)
  let p,
    group,
    hall,
    found,
    show = false,
    people,
    light = [0, 1, 2][hour] ?? 0,
    wide = false,
    levels = 3,
    first = true,
    pos,
    zone,
    yaw,
    pitch,
    tier = 0,
    name = '',
    zoom = 1,
    elapsed = 0,
    walk = 0,
    tick = 0,
    loop = 0,
    stopped = false
  const files = new Set()
  const keys = new Set()
  const placing = labels($('labels'), $('pins'), (label, status, s, link, ref) => {
    page(
      label,
      '<p class="reading">' +
        (typeof s === 'function' ? s(p) : s) +
        '</p><p><a target="_blank" rel="noopener" href="' +
        link +
        '">' +
        ref +
        ' ↗</a></p><hr><button id="pinPlan">Open the plan</button><button id="pinBook">See all sources</button>',
      status,
    )
    $('pinPlan').onclick = showPlan
    $('pinBook').onclick = ledger
  })
  let stickX = 0,
    stickY = 0,
    drag = null,
    then = 0,
    command
  const notify = (s) => {
    $('alert').textContent = s
    $('alert').classList.add('show')
    clearTimeout(tick)
    tick = setTimeout(() => $('alert').classList.remove('show'), 3000)
  }
  function resize() {
    canvas.setPixelRatio(min(1.8, devicePixelRatio, Math.sqrt(2490000 / (innerWidth * innerHeight))))
    canvas.setSize(innerWidth, innerHeight, false)
    cam.aspect = innerWidth / innerHeight
    cam.updateProjectionMatrix()
  }
  resize()
  addEventListener('resize', resize, on)
  function lights() {
    const [a, b, c, col, power, sky, hemi, fog, crush] = [
      [15, 23, 22, 0xffedc9, 3.95, 0xdeecff, 1.33, 0xe8d4b8, 0],
      [-21, 16, 22, 0xffb06e, 4.02, 0xe0d6e8, 1.13, 0xf1c093, 0.69],
      [12, 29, 17, 0xe0eaff, 1.11, 0xecf1ff, 1.83, 0xc5ccd0, 0],
    ][light]
    sun.position.set(a, b, c)
    sun.color.set(col)
    sun.intensity = power
    amb.color.set(sky)
    amb.intensity = hemi
    bounce.intensity = [1.14, 0.87, 0.5][light]
    u.sunDir.value.copy(sun.position).normalize()
    u.storm.value = light === 2 ? 0.83 : 0.037
    u.dusk.value = crush
    scene.fog.color.set(fog)
    motes.material.opacity = light === 2 ? 0.12 : 0.45
    $('sun').innerHTML = icon(['sun', 'gold', 'ink'][light])
  }
  function performanceDay(on) {
    show = on
    if (on && !people) people = company(hall, p)
    if (people) people.group.visible = on
    $('date').querySelector('span').textContent = on ? '1 February' : 'October'
    $('period').textContent =
      name === 'dig'
        ? 'Selected remains · diagram'
        : on
          ? 'The Jew of Malta · 1 Feb'
          : 'October · Closed to plays'
    $('quiet').setAttribute('aria-pressed', !on)
    $('company').setAttribute('aria-pressed', on)
    daybook.hidden = true
    if (on && pos && blocked(pos, zone)) visit(name)
  }
  function rebuild() {
    if (group) {
      const dead = new Set()
      group.traverse((o) => {
        o.geometry?.dispose()
        o.skeleton?.dispose()
        for (const m of [o.material].flat()) if (m) dead.add(m)
      })
      for (const m of dead) {
        m.map?.dispose()
        m.dispose()
      }
      group.removeFromParent()
    }
    people = null
    group = new T.Group()
    scene.add(group)
    p = survey(wide, levels)
    hall = new T.Group()
    found = new T.Group()
    group.add(hall, found)
    earth(hall, p)
    galleries(hall, p)
    boards(hall, p)
    estate(group, p)
    footings(found, p)
    hall.visible = name !== 'dig'
    found.visible = !hall.visible
    performanceDay(show)
  }
  const places = [
    ['yard', 'Yard', 'The yard'],
    ['stage', 'Stage', 'The stage'],
    ['back', 'Tiring house', 'The tiring house'],
    ['west', 'West entry', 'Gallery stairs'],
    ['gallery', 'Galleries', 'The galleries'],
    ['lane', 'Maid Lane', 'Maiden Lane'],
    ['aerial', 'Above', 'The Little Rose'],
    ['dig', 'Footings', 'The footings'],
  ]
  function close() {
    leaf.close()
    keys.clear()
    daybook.hidden = true
    stickX = stickY = 0
    touch.firstChild.style.transform = ''
  }
  function visit(key) {
    close()
    const gallery = p.point(6, 0.31, 0.073)
    const views = {
      yard: [-1.83, 9.42, 0.16, 0.198, 0],
      stage: [0.1, -3.67, PI - 0.07, 0.085, 0],
      back: [-1.72, -6.15, 1.23, -0.129, 0],
      west: [-3.99, 5.0, -1.44, 0.115, 0],
      gallery: [...gallery, atan2(-gallery[0], gallery[1] + 2.12), -0.481, levels - 1],
      lane: [-4.61, 24.05, 0.23, 0.277, 0],
      aerial: [0, 2, -0.42, -0.88, 0],
      dig: [0, 2, -0.035, -1.27, 0],
    }
    name = key
    hall.visible = name !== 'dig'
    found.visible = !hall.visible
    ;[, , , pitch, tier] = views[key]
    pos = views[key].slice(0, 2)
    yaw = views[key][2]
    zone = key === 'west' ? 'yard' : key
    zoom = 1
    walk = 0
    will.root.rotation.y = PI - yaw
    if (key === 'gallery' || key === 'back' || key === 'west') first = true
    refresh()
  }
  function refresh() {
    $('period').textContent =
      name === 'dig'
        ? 'Selected remains · diagram'
        : show
          ? 'The Jew of Malta · 1 Feb'
          : 'October · Closed to plays'
    const place = places.find((k) => k[0] === name)
    if ($('tour').scrollWidth > $('tour').clientWidth)
      $('tour')
        .querySelector('[data-place=' + name + ']')
        ?.scrollIntoView({ inline: 'center', block: 'nearest' })
    $('title').textContent =
      zone === 'gallery'
        ? ['Lower gallery', 'Middle gallery', 'Upper gallery'][tier === 1 && levels === 2 ? 2 : tier]
        : place[2]
    $('learn').querySelector('span').textContent = evidence[name][0]
    for (const b of $('tour').children) b.setAttribute('aria-pressed', b.dataset.place === name)
    $('eye').setAttribute('aria-pressed', !first)
  }
  for (const [i, [k, s]] of places.entries()) {
    const b = document.createElement('button')
    b.innerHTML = '<em>' + (i + 1) + '</em>' + s
    b.dataset.place = k
    b.onclick = () => visit(k)
    b.title = s + ' (' + (i + 1) + ')'
    $('tour').append(b)
  }
  const dot = (a, b, q) =>
    cap(((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / (dist(a, b) ** 2 || 1), 0, 1)
  function passage(q) {
    for (const [i, d] of p.doors.entries()) {
      const start = d.up,
        end = i ? d.end : [-3.52, 19.4],
        width = i ? 0.485 : 0.783
      if (dist(q, nearest(q, start, end)) < width && dot(start, end, q) > 0) {
        const t = dot(start, d.loc, q),
          u = dot(d.end, end, q)
        return {
          i,
          y: damp(ground(...start), deck, t) - 0.74 * u,
          loc: t < 1 ? 'yard' : i ? 'gallery' : u > 0 ? 'lane' : 'entry',
        }
      }
    }
  }
  function site(q, z) {
    const [x, v] = q
    if (z === 'stage')
      return contains(p.stage, x, v) && edge(q, p.stage) > 0.19 && !col.some((c) => dist(q, c) < 0.5) ? z : null
    if (z === 'back') {
      const outline = [...p.outer.slice(-1), ...p.outer.slice(0, 3), ...p.stage.slice(0, 4).reverse()]
      return contains(outline, x, v) &&
        edge(q, outline) > 0.43 &&
        v > -7.72 &&
        !(Math.abs(x) > 1.68 && v < -6.73)
        ? z
        : null
    }
    if (z === 'aerial' || z === 'dig') return z
    if (!tier) {
      const pass = passage(q)
      if (pass) return pass.loc
      if (contains(p.yard, x, v) && edge(q, p.yard) > 0.226) return 'yard'
      if (v >= 19.99 + 0.232 * x && v < 26 + 0.22 * x && x > -16 && x < 11) return 'lane'
    }
    if (z === 'lane' || z === 'entry') return null
    if (
      contains(p.outer, x, v) &&
      !contains(p.inner, x, v) &&
      edge(q, p.outer) > 0.265 &&
      edge(q, p.inner) > 0.151
    ) {
      if (v < -3.48) return null
      if (z !== 'gallery') return null
      if (p.inner.some((k) => dist(k, q) < 0.304)) return null
      if (p.benches.some((b) => b.tier === tier && dist(q, nearest(q, b.a, b.b)) < 0.174)) return null
      return 'gallery'
    }
    return null
  }
  function blocked(q, z) {
    if (!show) return false
    return (z === 'stage' ? people.players : z === 'yard' ? people.obstacles : []).some(
      (c) => dist(q, c) < 0.49,
    )
  }
  function height() {
    if (!tier && ['entry', 'yard', 'gallery', 'lane'].includes(zone)) {
      const door = passage(pos)
      if (door) return door.y
    }
    if (zone === 'lane') return 0.6
    if (zone === 'yard') return ground(...pos)
    return tiers[tier]
  }
  function move(dt) {
    const down = (...list) => (list.some((k) => keys.has(k)) ? 1 : 0)
    yaw += dt * 1.58 * (down('ArrowRight') - down('ArrowLeft'))
    pitch = cap(
      pitch + dt * (down('PageUp') - down('PageDown')),
      -1.45,
      zone === 'aerial' || zone === 'dig' ? -0.12 : 1.43,
    )
    const f = down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown') + stickY,
      r = down('KeyD') - down('KeyA') + stickX
    if (zone === 'aerial' || zone === 'dig') {
      zoom = cap(zoom - dt * f * 0.45, 0.58, 1.65)
      yaw += dt * r * 0.62
      return
    }
    const speed =
      (down('ShiftLeft', 'ShiftRight') ? 3.69 : zone === 'gallery' ? 1.25 : 1.98) / max(1, hypot(f, r))
    const vx = (f * sin(yaw) + r * cos(yaw)) * speed,
      vz = (-f * cos(yaw) + r * sin(yaw)) * speed
    const from = pos,
      n = Math.ceil(dt / 0.025)
    for (let i = 0; i < n && (f || r); i++) {
      for (const [x, z] of [
        [vx, vz],
        [vx, 0],
        [0, vz],
      ]) {
        if (!x && !z) continue
        const next = [pos[0] + (x * dt) / n, pos[1] + (z * dt) / n],
          location = site(next, zone)
        if (location && !blocked(next, location)) {
          pos = next
          zone = location
          break
        }
      }
    }
    walk = dist(from, pos) / max(dt, 0.00001)
    if (walk > 0.02) {
      const a = atan2(pos[0] - from[0], pos[1] - from[1]) - will.root.rotation.y
      will.root.rotation.y += atan2(sin(a), cos(a)) * (1 - Math.exp(-dt * 13))
      const newKey =
        zone === 'entry' ? 'lane' : zone === 'yard' && dist(pos, p.doors[1].loc) < 4.27 ? 'west' : zone
      if (newKey !== name) {
        name = newKey
        refresh()
      }
    }
  }
  function suggestion() {
    let c = null
    const near = (a, x) => dist(a, pos) < x
    if (zone === 'stage') c = pos[1] < -2.59 ? ['Behind the doors', 'back'] : ['Step down to the yard', 'yard']
    if (zone === 'yard' && pos[1] < 1.85 && Math.abs(pos[0]) < 4.71) c = ['Step onto the boards', 'stage']
    if (zone === 'yard' && near(p.doors[1].loc, 4.65)) c = ['Climb to the galleries', 'gallery']
    if (zone === 'back') c = ['Take the stage', 'stage']
    if (zone === 'entry' || zone === 'lane') c = ['Go to the yard', 'yard']
    if (zone === 'gallery')
      c = [
        tier ? 'Descend one level' : 'Go up a level',
        () => {
          tier = tier ? tier - 1 : 1
          pos = p.point(6, 0.31, 0.073)
          yaw = atan2(-pos[0], pos[1] + 2.12)
          pitch = -0.22 * tier
          refresh()
        },
      ]
    if (zone === 'aerial') c = ['Enter the yard', 'yard']
    if (zone === 'dig') c = ['Raise the house', 'aerial']
    command = c?.[1]
    $('act').hidden = !c
    if (c && $('act').lastChild.textContent !== c[0]) $('act').lastChild.textContent = c[0]
  }
  function camera() {
    const aerial = zone === 'aerial' || zone === 'dig'
    const direction = vec(sin(yaw) * cos(pitch), sin(pitch), -cos(yaw) * cos(pitch))
    const y = height()
    will.root.position.set(pos[0], y + 0.017, pos[1])
    shade.position.set(pos[0], y + 0.019, pos[1])
    will.root.visible = shade.visible = !first && !aerial
    const ratio = max(1, min(1.4, 1 / cam.aspect))
    cam.fov = aerial
      ? 48
      : min(97, (first ? (name === 'yard' || name === 'lane' ? 71 : 61) * zoom : 65) * ratio)
    cam.updateProjectionMatrix()
    if (aerial) {
      cam.position
        .set(0.03, zone === 'dig' ? 0.5 : 5, 2.6)
        .addScaledVector(direction, -(zone === 'dig' ? 31.5 : 39.5) * zoom * ratio)
    } else if (first) {
      cam.position.set(pos[0], y + 1.564 * will.root.scale.y + 0.016 * sin(elapsed * 9) * min(walk, 1), pos[1])
    } else {
      const unit = will.root.scale.y
      const centre = vec(pos[0], y + 1.17 * unit, pos[1])
      const offset = direction.clone()
      offset.y = Math.min(-0.083, direction.y - 0.224)
      let length = 0
      for (let d = 0.09; d < 3.43 * zoom; d += 0.09) {
        const q = [pos[0] - offset.x * d, pos[1] - offset.z * d]
        if (!site(q, zone)) break
        length = d
      }
      cam.position.copy(centre).addScaledVector(offset, -length)
      if (length < 0.86) {
        will.root.visible = shade.visible = false
        cam.position.y = y + 1.56 * unit
      }
    }
    cam.lookAt(cam.position.clone().add(direction))
    sky.position.copy(cam.position)
  }
  function dialog(html, cls = '') {
    keys.clear()
    stickX = stickY = 0
    daybook.hidden = true
    leaf.className = cls
    sheet.innerHTML = html
    if (!leaf.open) leaf.showModal()
    leaf.scrollTop = 0
  }
  function showPlan() {
    if (!leaf.open || leaf.className !== 'map') dialog('', 'map')
    chart(sheet, p, visit, () => {
      wide = !wide
      rebuild()
      showPlan()
    })
  }
  function page(title, body, label = 'The Rose · Bankside') {
    dialog('<div class="page"><small>' + label + '</small><h2>' + title + '</h2>' + body + '</div>')
  }
  function historical() {
    const record = evidence[name]
    page(
      record[0],
      '<p class="reading">' +
        record[1] +
        '</p><p>' +
        record[2] +
        '</p><hr>' +
        record[3] +
        '<hr><button id="openMap">See measured plan</button><button id="openBook">All sources</button>',
      places.find((k) => k[0] === name)[2] + ' · Field note',
    )
    $('openMap').onclick = showPlan
    $('openBook').onclick = ledger
  }
  function ledger() {
    page(
      'Evidence for the Rose',
      '<p>Compare the recorded finds with the choices made for this reconstruction. Both downloads work offline.</p><button id="readMap">Open the plan</button><button id="saveNotes">Save source notes</button><button id="saveData">Save measurements</button><hr>' +
        notes,
    )
    $('readMap').onclick = showPlan
    const save = (s, n) => {
      const a = document.createElement('a')
      a.download = n
      a.href = URL.createObjectURL(new Blob([s], { type: 'text/plain;charset=utf-8' }))
      a.click()
      files.add(a.href)
      setTimeout(() => files.delete(a.href) && URL.revokeObjectURL(a.href), 30000)
    }
    $('saveNotes').onclick = () => save(book, 'Rose - evidence.md')
    $('saveData').onclick = () => save(measureCSV, 'Rose measurements.csv')
  }
  function controls() {
    page(
      'Explore the playhouse',
      '<p>Click Labels for source notes on the building. Green dots mark physical evidence, red diamonds mark written records and open circles mark hypotheses.</p><p>Walk into the yard from Maiden Lane or choose a viewpoint below. Use the prompts to cross between areas. Some changes of level are jumps between positions. Try the date menu to see the company on stage.</p><p class="ctrl"><strong>WASD · Shift</strong>Walk · Run<strong>Drag · Scroll</strong>Look · Zoom<strong>1–8</strong>Choose a viewpoint<strong>E · V</strong>Use prompt · Change view<strong>C · P · I</strong>Labels · Plan · Source notes<strong>T · F</strong>Lighting · Hide controls<strong>H · Esc</strong>Controls · Close<strong>M</strong>Mute or resume</p><button id="roseAudio">Toggle sound</button><hr><h3>Try another reconstruction</h3><p>There is no surviving elevation. Choose the number of gallery tiers and a reading of the stage width. These are independent tests.</p><button id="levels">Try ' +
        (levels === 3 ? 'two' : 'three') +
        ' tiers</button><button id="width">Use the ' +
        (wide ? 'drawn' : '8.4 m') +
        ' front</button><p class="aside">Showing ' +
        levels +
        ' tiers and a ' +
        measures(p).front.toFixed(2) +
        ' m front. The two-tier test keeps the same stage canopy and lower floor heights.</p><hr><a id="return">Return to Bankside ↗</a>',
    )
    const speaker = $('roseAudio')
    const label = () => (speaker.textContent = audio.status() === 'Sound on' ? 'Mute' : 'Sound on')
    label()
    speaker.onclick = () => { audio.toggle(); label() }
    // The link shows where it leads, for a page that leaves by address.
    $('return').href = back
    $('return').onclick = (e) => {
      e.preventDefault()
      leave()
    }
    $('levels').onclick = () => {
      levels = 5 - levels
      rebuild()
      visit(name)
      notify(levels + ' gallery levels')
    }
    $('width').onclick = () => {
      wide = !wide
      rebuild()
      visit(name)
      notify('Stage front · ' + measures(p).front.toFixed(2) + ' m')
    }
  }
  function toggle() {
    if (zone === 'aerial' || zone === 'dig') {
      visit('yard')
      first = false
    } else {
      first = !first
      if (!first && name === 'yard' && pos[1] > 7.4) pos = [-0.48, 6.94]
    }
    zoom = 1
    refresh()
  }
  function hide() {
    $('hud').hidden = !$('hud').hidden
    $('restore').hidden = !$('hud').hidden
  }
  $('eye').onclick = toggle
  $('expand').onclick = hide
  $('restore').onclick = hide
  $('settings').onclick = controls
  $('records').onclick = ledger
  $('learn').onclick = historical
  $('sun').onclick = () => {
    light = (light + 1) % 3
    lights()
    notify(['Daylight', 'Low sun', 'Cloud cover'][light])
  }
  $('date').onclick = () => (daybook.hidden = !daybook.hidden)
  $('quiet').onclick = () => performanceDay(false)
  $('company').onclick = () => {
    performanceDay(true)
    notify('Lord Strange’s Men · Illustrative staging')
  }
  $('exit').onclick = close
  $('plan').onclick = showPlan
  $('act').onclick = () => (typeof command === 'string' ? visit(command) : command?.())
  leaf.onclick = (e) => {
    if (e.target === leaf) close()
  }
  // The Rose owns the keyboard while it is open. Keys are caught on window
  // in the capture phase and stopped there, so the page beneath never sees
  // them, except in capture listeners of its own on window.
  const own = { signal, capture: true }
  addEventListener(
    'keydown',
    (e) => {
      e.stopPropagation()
      if (e.ctrlKey || e.metaKey || e.altKey || leaf.open) return
      if (e.code === 'KeyM' && !e.repeat) {
        audio.toggle()
        notify(audio.status())
        return
      }
      if (e.code === 'Escape') {
        daybook.hidden = true
        if ($('hud').hidden) hide()
        return
      }
      if (e.repeat) return
      const digit = Number(e.key)
      if (places[digit - 1]) visit(places[digit - 1][0])
      const id = {
        KeyC: 'labels',
        KeyE: 'act',
        KeyV: 'eye',
        KeyH: 'settings',
        KeyI: 'records',
        KeyP: 'plan',
        KeyF: 'expand',
        KeyT: 'sun',
      }[e.code]
      if (id) $(id).click()
      keys.add(e.code)
    },
    own,
  )
  addEventListener(
    'keyup',
    (e) => {
      e.stopPropagation()
      keys.delete(e.code)
    },
    own,
  )
  addEventListener(
    'blur',
    () => {
      keys.clear()
      stickX = stickY = 0
      drag = null
    },
    on,
  )
  frame.onpointerdown = (e) => {
    frame.setPointerCapture(e.pointerId)
    drag = { x: e.clientX, y: e.clientY, yaw, pitch }
    daybook.hidden = true
  }
  frame.onpointermove = (e) => {
    if (!drag) return
    yaw = drag.yaw - (e.clientX - drag.x) * 0.0053
    pitch = cap(
      drag.pitch + (e.clientY - drag.y) * 0.0044,
      -1.51,
      zone === 'aerial' || zone === 'dig' ? -0.12 : 1.48,
    )
  }
  frame.onlostpointercapture = () => (drag = null)
  frame.onwheel = (e) => {
    if (!leaf.open)
      zoom = cap(zoom * Math.exp(e.deltaY * 0.001), 0.56, zone === 'aerial' || zone === 'dig' ? 1.65 : 1.35)
  }
  const touch = $('touch')
  touch.onpointerdown = (e) => {
    touch.setPointerCapture(e.pointerId)
    touch.onpointermove(e)
  }
  touch.onpointermove = (e) => {
    if (!touch.hasPointerCapture(e.pointerId)) return
    const box = touch.getBoundingClientRect()
    stickX = cap((e.clientX - box.x - 37) / 32, -1, 1)
    stickY = cap((box.y + 37 - e.clientY) / 32, -1, 1)
    touch.firstChild.style.transform = 'translate(' + 27 * stickX + 'px,' + -27 * stickY + 'px)'
  }
  touch.onlostpointercapture = () => {
    stickX = stickY = 0
    touch.firstChild.style.transform = ''
  }
  function draw(ms) {
    if (stopped) return
    const dt = then ? Math.min((ms - then) / 1000, 0.075) : 0.016
    then = ms
    if (!leaf.open) {
      elapsed += dt
      move(dt)
      audio.tick(show, zone, walk, dt)
      suggestion()
      camera()
      if (will.root.visible) {
        will.update(elapsed, dt, walk, walk > 2.3 ? 'run' : 'idle')
        hang(will, dt, { ground: will.root.position.y })
      }
      if (show) people.update(elapsed)
      u.time.value = elapsed
      birds(elapsed, 0)
      motes.position.set(0.61 * sin(elapsed * 0.43), 0.45 * sin(elapsed * 0.27), cos(elapsed * 0.23))
      canvas.render(scene, cam)
      placing(cam, name, p)
      $('loading').hidden = true
    }
    loop = requestAnimationFrame(draw)
  }
  lights()
  rebuild()
  visit('yard')
  loop = requestAnimationFrame(draw)

  // A snapshot of where the player is, for the checks in tests/.
  const state = () => ({
    name,
    zone,
    pos,
    tier,
    show,
    first,
    elapsed,
    levels,
    wide,
    light,
    sound: audio.status(),
    count: show ? people.count : 0,
    measures: measures(p),
    triangles: canvas.info.render.triangles,
    draws: canvas.info.render.calls,
  })

  // Stop drawing and give back the GPU: every geometry, material, texture
  // and shadow map in the scene, then the context itself.
  function dispose() {
    stopped = true
    cancelAnimationFrame(loop)
    clearTimeout(tick)
    for (const url of files) URL.revokeObjectURL(url)
    files.clear()
    if (leaf.open) leaf.close()
    const textures = new Set()
    scene.traverse((o) => {
      o.geometry?.dispose()
      o.skeleton?.dispose()
      o.shadow?.dispose()
      for (const m of [o.material].flat()) {
        if (!m) continue
        for (const v of Object.values(m)) if (v?.isTexture) textures.add(v)
        for (const { value } of Object.values(m.uniforms || {})) if (value?.isTexture) textures.add(value)
        m.dispose()
      }
    })
    for (const t of textures) t.dispose()
    canvas.dispose()
    canvas.forceContextLoss()
  }
  return { state, dispose }
}
