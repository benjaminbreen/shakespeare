import * as T from 'three'
import { makePerson } from '../players.js'
import { makePerson as prototype } from './old/players.js'

const $ = (id) => document.getElementById(id)
const { max, min, round, PI } = Math
const lights = {
  day: [
    '#fff1d9',
    '#d2e6ff',
    '#e6b698',
    '#ffdfa8',
    2.58,
    1.43,
    3.57,
    ['#172523', '#586451', '#20342f', '#101c1b', '#877456'],
  ],
  gold: [
    '#ffb965',
    '#ffcf9a',
    '#8d4a41',
    '#ffc474',
    3.36,
    0.89,
    2.22,
    ['#271b19', '#895236', '#352322', '#181616', '#9b6332'],
  ],
  moon: [
    '#94bef3',
    '#afcaf0',
    '#786080',
    '#92caff',
    1.58,
    1.02,
    3.92,
    ['#0c1824', '#314c60', '#142a38', '#0e161f', '#517584'],
  ],
  ink: ['#fff', '#fff', '#fff', '#fff', 0, 0, 0, ['#272c26', '#d4c7a7', '#a39f85', '#192421', '#dbcca9']],
}
export function atelier(change, select, turnLabel) {
  const canvas = $('canvas'),
    paper = $('ground'),
    pic = $('photo')
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: false })
  renderer.autoClear = false
  renderer.setClearColor(0x121815, 0)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const world = new T.Scene(),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.05, 20)
  const sun = new T.DirectionalLight(),
    rim = new T.DirectionalLight(),
    fill = new T.HemisphereLight(),
    bounce = new T.DirectionalLight()
  const ink = new T.MeshBasicMaterial({ color: 0x211e1d, side: T.DoubleSide })
  world.add(sun, rim, fill, bounce, sun.target)
  sun.castShadow = true
  sun.target.position.set(0, 1, 0)
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -1.15, right: 1.15, top: 1.15, bottom: -1.15, near: 0.1, far: 11 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = -0.00027
  sun.shadow.normalBias = 0.002
  sun.shadow.intensity = 0.69
  sun.shadow.radius = 3
  bounce.position.set(3, 0.5, 2)
  bounce.color.set(0xcaddeb)
  rim.position.set(2, 2.3, -3)
  let w, h, dpr, spacing, first, scale, base, top, bottom, labelY, ops
  let suspended = false
  let group = [],
    angles = 0,
    actors = new Map(),
    dirty = true,
    thumb = '',
    tick = 0,
    prev = 0
  // Procedural canvas grain stays exportable on file: pages in WebKit.
  const cloth = document.createElement('canvas')
  cloth.width = cloth.height = 512
  const texture = cloth.getContext('2d')
  let noise = 1731
  const rng = () => (noise = Math.imul(noise, 16807) >>> 0) / 4294967296
  for (let step = 128; step >= 1; step /= 2) {
    const paint = document.createElement('canvas')
    paint.width = paint.height = 512 / step
    const context = paint.getContext('2d')
    const image = context.createImageData(paint.width, paint.height)
    for (let i = 0; i < image.data.length; i += 4) {
      image.data[i] = image.data[i + 1] = image.data[i + 2] = rng() * 255
      image.data[i + 3] = 255
    }
    context.putImageData(image, 0, 0)
    texture.globalAlpha = step === 128 ? 1 : step === 1 ? 0.38 : 0.25
    texture.drawImage(paint, 0, 0, 512, 512)
  }
  const repeat = paper.getContext('2d').createPattern(cloth, 'repeat')
  function setLights(mode) {
    const [a, b, c, d, e, f, g] = lights[mode]
    world.overrideMaterial = mode === 'ink' ? ink : null
    sun.position.set(-3, mode === 'gold' ? 1.24 : 4.8, 3.45)
    sun.color.set(a)
    sun.intensity = e
    fill.color.set(b)
    fill.groundColor.set(c)
    fill.intensity = f
    rim.color.set(d)
    rim.intensity = g
    bounce.intensity = mode === 'day' ? 0.51 : 0.14
  }
  function setGroup(list, state) {
    ops = state
    const pool = new Map()
    group = list.map((item) => {
      const { d, original } = item
      const id = original ? 'old' + d.slot : JSON.stringify(d)
      let fig = actors.get(id) || pool.get(id)
      if (!fig) {
        fig = original ? prototype(d.kind, d.slot) : makePerson(d.kind, d.slot, d, true)
        fig.begin = true
      }
      pool.set(id, fig)
      return { ...item, fig, id }
    })
    for (const [id, fig] of actors)
      if (!pool.has(id))
        fig.root.traverse((x) => {
          x.geometry?.dispose()
          x.skeleton?.dispose()
        })
    actors = pool
    dirty = true
    setLights(ops.light)
    layout()
  }
  function layout() {
    w = canvas.clientWidth
    h = canvas.clientHeight
    if (!w || !h) return
    dpr = min(2, window.devicePixelRatio, Math.sqrt(3200000 / (w * h)))
    if (
      canvas.width !== Math.floor(w * dpr) ||
      canvas.height !== Math.floor(h * dpr) ||
      renderer.getPixelRatio() !== dpr
    ) {
      renderer.setPixelRatio(dpr)
      renderer.setSize(w, h, false)
      paper.width = canvas.width
      paper.height = canvas.height
    }
    const narrow = innerWidth <= 820
    const titleH = $('tools').offsetTop + $('tools').offsetHeight
    const bar = $('bar').offsetHeight
    top = titleH + (narrow ? 10 : 20)
    const labelH = narrow ? 40 : 62
    const lowest = h - bar - labelH - (narrow ? 6 : 18)
    bottom = lowest - (narrow ? 14 : 28)
    const count = group.length
    spacing = min((w * (narrow ? 0.97 : 0.935)) / count, (bottom - top) * (ops.portrait ? 0.93 : 0.69))
    first = (w - spacing * (count - 1)) / 2
    const running = ops.motion === 'run' || ops.motion === 'walk'
    scale = min((bottom - top) / 2.09, spacing / (running ? 0.915 : 0.674))
    base = bottom - min((bottom - top - 2.09 * scale) * 0.48, h * 0.17)
    if (ops.portrait) {
      const framing = min(bottom - top, spacing * (count > 2 ? 1.94 : 1.36))
      const center = (top + bottom) * 0.5
      top = center - framing / 2
      bottom = center + framing / 2
    }
    labelY = round((ops.portrait ? bottom : base) + (narrow ? 14 : 28))
    change({ list: group, spacing, labelY })
    background()
    dirty = true
  }
  // Paint a stationary cloth behind the transparent 3D view. Only repaint it
  // for a change of layout, light, or selection.
  let backgroundKey = ''
  function background() {
    const key = [
      w,
      h,
      group.length,
      ops.light,
      ops.portrait,
      ops.motion,
      ops.selected,
      spacing,
      base,
      top,
      bottom,
    ].join('/')
    if (backgroundKey === key) return
    backgroundKey = key
    const c = paper.getContext('2d')
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    const [shade, glow, wall, edge, floor] = lights[ops.light][7]
    const inked = ops.light === 'ink'
    const wash = c.createLinearGradient(0, 0, 0, h)
    for (const [stop, paint] of [
      [0, shade],
      [0.36, wall],
      [0.64, wall],
      [1, edge],
    ])
      wash.addColorStop(stop, paint)
    c.fillStyle = wash
    c.fillRect(0, 0, w, h)
    function pool(x, y, r, k, paint, alpha) {
      c.save()
      c.translate(x, y)
      c.scale(r, k)
      const g = c.createRadialGradient(0, 0, 0.02, 0, 0, 1)
      g.addColorStop(0, paint)
      g.addColorStop(1, paint + '00')
      c.globalAlpha = alpha
      c.fillStyle = g
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
    function line(x, y, X, Y, color, l = 1) {
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(X, Y)
      c.strokeStyle = color
      c.lineWidth = l
      c.stroke()
    }
    const lit = (top + (ops.portrait ? bottom : base)) * 0.5
    pool(w * 0.46, lit, w * 0.74, (base - top) * 0.84, glow, inked ? 0.91 : 0.89)
    if (inked) {
      let stripe = c.createLinearGradient(0, top - 24, 0, base + 24)
      ;[
        [0, '00'],
        [0.12, 'ff'],
        [0.94, 'ff'],
        [1, '00'],
      ].forEach(([n, a]) => stripe.addColorStop(n, glow + a))
      c.fillStyle = stripe
      c.fillRect(0, top - 24, w, base - top + 48)
    }
    if (!ops.portrait) {
      pool(w * 0.48, base - 0.06 * scale, w * 0.7, scale * 0.47, floor, 0.66)
      pool(w * 0.5, base + 0.48 * scale, w, 0.46 * scale, edge, 0.85)
      if (w > 475) {
        // Half-metre marks on the two outside edges.
        for (let side of [-1, 1]) {
          const x = side === 1 ? w - 18 : 18
          const ruler = inked ? '#4b361e88' : '#f5d4977a'
          line(x, base, x, base - scale * 2, ruler, 0.6)
          for (let j = 0; j <= 40; j++) {
            const y = base - (scale * j) / 20
            line(x, y, x - side * (j % 10 === 0 ? 11 : j % 2 === 0 ? 6 : 3), y, ruler, 0.7)
            if (j % 10 === 0 && j && side < 0 && w > 700) {
              c.font = '11px Archivo'
              c.fillStyle = inked ? '#634330' : '#ead4abc9'
              c.textAlign = 'left'
              c.fillText(j * 5, 33, y + 3)
            }
          }
        }
      }
    }
    group.forEach(({ selected }, i) => {
      const x = first + spacing * i
      if (ops.portrait) {
        const width = spacing * 0.952
        const border = selected ? '#f4ce8cdc' : '#fae6c84a'
        c.fillStyle = inked ? '#d3caac' : '#0c1b1977'
        c.fillRect(x - width / 2, top, width, bottom - top)
        c.save()
        c.beginPath()
        c.rect(x - width / 2, top, width, bottom - top)
        c.clip()
        pool(x - width * 0.15, lit - width * 0.24, width, width * 1.2, glow, 0.95)
        c.restore()
        c.strokeStyle = border
        c.lineWidth = 1
        c.strokeRect(x - width / 2, top, width, bottom - top)
      } else {
        pool(x - 0.04 * scale, base - 0.94 * scale, 0.55 * scale, 1.16 * scale, glow, selected ? 0.39 : 0.13)
        const r = scale * 0.339
        pool(x + scale * 0.134, base - 0.04 * scale, r * 1.8, r * 0.28, '#090b09', 0.39)
        pool(x, base + 0.016 * scale, r * 1.24, r * 0.29, '#090908', 0.92)
        if (selected) {
          c.strokeStyle = inked ? '#84572b' : '#f6d695c9'
          c.lineWidth = 1.2
          c.beginPath()
          c.ellipse(x, base + 0.009 * scale, r * 0.88, r * 0.187, 0, 0, Math.PI * 2)
          c.stroke()
        }
      }
    })
    {
      c.save()
      c.globalCompositeOperation = 'soft-light'
      c.globalAlpha = 0.31
      c.fillStyle = repeat
      c.fillRect(0, 0, w, h)
      c.restore()
    }
  }
  function pose(fig, dt) {
    const run = ops.motion === 'run'
    const speed = run ? 4.1 : ops.motion === 'walk' ? 1.53 : 0
    // Carry the pose across a reconstruction while editing or paused.
    const phase = fig.profile ? tick * (run ? 11.5 : 7.12) + fig.profile.slot * 0.74 : undefined
    fig.update(tick, fig.begin ? 0 : dt, speed, run ? 'walk' : ops.motion, phase)
    fig.begin = false
  }
  const tracker = new T.Vector3()
  function view(fig, x, y, width, height, units, focus, angle, above) {
    const root = fig.root
    root.rotation.y = angle
    world.add(root)
    cam.left = -width / units / 2
    cam.right = -cam.left
    cam.top = height / units / 2
    cam.bottom = -cam.top
    let cx = 0
    if (above < 0.2) {
      const pivot = fig.head.getWorldPosition(tracker)
      focus += pivot.y - (1.575 - (fig.drop || 0)) * root.scale.y
      cx = pivot.x
    }
    cam.position.set(cx, focus + above, 5)
    cam.lookAt(cx, focus, 0)
    cam.updateProjectionMatrix()
    renderer.setViewport(round(x - width / 2), round(y), round(width), round(height))
    renderer.render(world, cam)
    world.remove(root)
  }
  function render(dt) {
    for (const fig of actors.values()) pose(fig, dt)
    const center = group.find((row) => row.selected)
    if (center && center.id !== thumb) {
      thumb = center.id
      const a = center.fig
      renderer.clear()
      setLights('day')
      const width = 184
      view(
        a,
        width / 2,
        h - width,
        width,
        width,
        width / 0.39,
        (1.642 - (a.drop || 0)) * a.root.scale.y,
        -0.235,
        0.105,
      )
      const ctx = pic.getContext('2d')
      ctx.fillStyle = '#4c5041'
      ctx.fillRect(0, 0, width, width)
      ctx.drawImage(canvas, 0, 0, width * dpr, width * dpr, 0, 0, width, width)
      setLights(ops.light)
    }
    renderer.clear()
    for (let i = 0; i < group.length; i++) {
      const { fig } = group[i],
        x = first + spacing * i
      if (ops.portrait) {
        const width = 0.952 * spacing,
          height = bottom - top
        const s = fig.root.scale.y
        const close = group.length < 3
        const units = min(width / (close ? 0.391 : 0.372), height / (close ? 0.466 : 0.57)) / s
        view(
          fig,
          x,
          h - bottom,
          width,
          height,
          units,
          ((close ? 1.63 : 1.566) - (fig.drop || 0)) * s,
          angles,
          0.058,
        )
      } else {
        const width = spacing * (group.length > 2 ? 1.66 : 1.32)
        const focus = (base - h / 2) / scale
        view(fig, x, 0, width, h, scale, focus, angles, 0.31)
      }
    }
    dirty = false
  }
  function frame(now) {
    const dt = min(0.065, (now - prev) / 1000)
    if (!suspended && ops && (dirty || (!ops.paused && dt > 0.016))) {
      if (!ops.paused) tick += dt
      render(ops.paused ? 0 : dt)
      prev = now
    }
    requestAnimationFrame(frame)
  }
  function turn(a) {
    angles = ((a + PI * 3) % (PI * 2)) - PI
    turnLabel(round((angles * 180) / PI))
    dirty = true
  }
  let drag
  canvas.onpointerdown = (e) => {
    drag = { x: e.clientX, y: e.clientY, a: angles, dist: 0 }
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (!drag) return
    const dx = e.clientX - drag.x
    drag.dist = max(drag.dist, Math.hypot(dx, e.clientY - drag.y))
    if (drag.dist > 4) turn(drag.a + dx * 0.011)
  }
  canvas.onpointercancel = () => (drag = null)
  canvas.onpointerup = (e) => {
    if (drag && drag.dist <= 4) {
      const x = e.clientX - canvas.getBoundingClientRect().x
      const idx = round((x - first) / spacing)
      if (group[idx]) select(group[idx])
    }
    drag = null
  }
  function capture() {
    render(0)
    const out = document.createElement('canvas')
    out.width = canvas.width
    out.height = canvas.height
    const c = out.getContext('2d')
    c.drawImage(paper, 0, 0)
    c.drawImage(canvas, 0, 0)
    c.scale(dpr, dpr)
    c.textAlign = 'center'
    c.fillStyle = '#f1d495'
    const small = w < 560
    c.font = (small ? 20 : 29) + 'px Fell'
    c.fillText('Shakespeare in Trouble', w / 2, small ? 25 : 41)
    c.font = '600 ' + (small ? 9 : 12) + 'px Archivo'
    c.fillText('BANKSIDE    ·    1593', w / 2, small ? 41 : 64)
    group.forEach(({ title, subtitle }, i) => {
      c.fillStyle = '#fff2d6'
      c.font = (small ? 17 : 25) + 'px Fell'
      c.fillText(title, first + spacing * i, labelY + (small ? 14 : 26))
      c.font = (small ? 10 : 13) + 'px Archivo'
      c.fillStyle = '#dac092'
      c.fillText(subtitle, first + spacing * i, labelY + (small ? 29 : 47))
    })
    c.font = (small ? 11 : 14) + 'px Archivo'
    c.fillStyle = '#d0c8b5'
    c.fillText(
      [
        $('motion').selectedOptions[0].text,
        $('light').selectedOptions[0].text,
        round((angles * 180) / PI) + '°',
      ].join('     ·     '),
      w / 2,
      h - (small ? 14 : 25),
    )
    return out
  }
  function sheet(cast, full = false) {
    if (full) cast = [...cast].sort((a, b) => a.height - b.height)
    const height = full ? 451 : 307
    // Draw one at a time so that a full portrait sheet fits on a small GPU.
    const out = document.createElement('canvas')
    out.width = 1620
    out.height = 1380 + 3 * (height - 307)
    const c = out.getContext('2d')
    const paper = c.createLinearGradient(0, 0, 0, out.height)
    paper.addColorStop(0, '#152320')
    paper.addColorStop(1, '#13211d')
    c.fillStyle = paper
    c.fillRect(0, 0, out.width, out.height)
    c.fillStyle = '#e9c983'
    c.textAlign = 'center'
    c.letterSpacing = '4px'
    c.font = '600 15px Archivo'
    c.fillText('SHAKESPEARE IN TROUBLE', 810, 43)
    c.letterSpacing = '0px'
    c.fillStyle = '#f8eed7'
    c.font = '47px Fell'
    c.fillText(full ? 'The cast by height' : 'The people of Bankside', 810, 97)
    for (const x of [54, 1110]) {
      c.strokeStyle = '#bca47199'
      c.lineWidth = 1
      c.strokeRect(x, 74, 456, 0)
      for (const edge of [x, x + 456]) {
        c.beginPath()
        c.moveTo(edge, 69)
        c.lineTo(edge + 5, 74)
        c.lineTo(edge, 79)
        c.lineTo(edge - 5, 74)
        c.fill()
      }
    }
    const width = 290
    const size = width * 2
    renderer.setPixelRatio(1)
    renderer.setSize(size, height * 2, false)
    setLights('day')
    for (let i = 0; i < cast.length; i++) {
      const d = cast[i],
        fig = makePerson(d.kind, d.slot, d, true)
      const x = 45 + (i % 5) * 310,
        y = 132 + Math.floor(i / 5) * (height + 85)
      const g = c.createRadialGradient(x + 105, y + 126, 3, x + 151, y + 150, 229)
      g.addColorStop(0, '#8a8667')
      g.addColorStop(0.67, '#505f50')
      g.addColorStop(1, '#2b3934')
      c.fillStyle = g
      c.fillRect(x, y, width, height)
      c.save()
      c.translate(x, y)
      c.fillStyle = repeat
      c.globalAlpha = 0.27
      c.globalCompositeOperation = 'soft-light'
      c.fillRect(0, 0, width, height)
      c.restore()
      c.strokeStyle = '#cead6da0'
      c.strokeRect(x - 0.5, y - 0.5, width + 1, height + 1)
      renderer.clear()
      // The same lights and camera as in the fitting room. Centre on the
      // head so the weight on the feet does not affect the frame.
      fig.update(1.17, 0, 0, 'idle')
      const s = fig.height
      const a = angles || [0.24, 0.11, -0.08, -0.24, -0.31][i % 5]
      if (full) {
        const units = height / 2.24
        for (const h of [0, 0.5, 1, 1.5, 2]) {
          c.fillStyle = '#eee0b337'
          c.fillRect(x, y + height - (0.09 + h) * units, width, 1)
        }
        c.fillStyle = '#10171299'
        c.beginPath()
        c.ellipse(x + width / 2, y + height - 0.09 * units, 65, 8, 0, 0, Math.PI * 2)
        c.fill()
        view(fig, size / 2, 0, size, height * 2, units * 2, 1.03, 0.035, 0.201)
      } else view(fig, size / 2, 0, size, height * 2, size / 0.453 / s, (1.637 - fig.drop) * s, a, 0.08)
      c.drawImage(canvas, x, y, width, height)
      c.fillStyle = '#f4ead1'
      c.font = '29px Fell'
      c.fillText(d.name, x + width / 2, y + height + 35)
      c.fillStyle = '#dec292'
      c.font = '550 14px Archivo'
      c.letterSpacing = '1.4px'
      c.fillText(
        d.job.toUpperCase() + '   ·   ' + (full ? d.height + ' CM' : d.age),
        x + width / 2,
        y + height + 58,
      )
      c.letterSpacing = '0px'
      fig.root.traverse((node) => {
        node.geometry?.dispose()
        node.skeleton?.dispose()
      })
    }
    c.font = '600 16px Archivo'
    c.letterSpacing = '3.5px'
    c.fillStyle = '#d8bf87'
    c.fillText(
      full ? 'BANKSIDE    ·    CHARACTER DESIGNS    ·    1593' : 'LONDON    ·    OCTOBER 1593',
      810,
      out.height - 31,
    )
    if (ops && !suspended) {
      setLights(ops.light)
      layout()
      render(0)
    }
    return out
  }
  new ResizeObserver(() => {
    if (ops) layout()
  }).observe(canvas)
  document.fonts.ready.then(() => {
    backgroundKey = ''
    if (ops) layout()
  })
  requestAnimationFrame(frame)
  return {
    setGroup,
    capture,
    sheet,
    suspend(enabled) {
      suspended = enabled
    },
    turn: (dir) => turn(dir ? angles + (dir * PI) / 4 : 0),
  }
}
