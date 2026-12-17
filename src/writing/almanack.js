import { julianDate } from './skyday.js'
import { paintBinding } from './binding.js'
import { engraving } from './cuts.js'
import style from './almanack.css?raw'

const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch],
  )
const paths = {
  moon: '<path d="M21 15A9 9 0 0 1 9 3 9.2 9.2 0 1 0 21 15ZM17 2v7m-3.5-3.5h7m0 3.5v4m-2-2h4"/>',
  sun:
    '<circle cx="12" cy="12" r="5"/>' +
    Array.from({ length: 12 }, (_, i) => `<path d="M12 1v3" transform="rotate(${30 * i} 12 12)"/>`).join(''),
  prev: '<path d="M16 5l-8 7 8 7"/>',
  next: '<path d="M8 5l8 7-8 7"/>',
  down: '<path d="M5 9l7 7 7-7"/>',
  close: '<path d="M5 5l14 14M5 19L19 5"/>',
  arrow: '<path d="M5 19L19 5M7 5h12v12"/>',
}
const icon = (k) => `<svg class="alm-i" aria-hidden="true" viewBox="0 0 24 24">${paths[k]}</svg>`
const star = `<svg aria-hidden="true" class="alm-rose" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0l1.4 8.7L20 4l-4.7 6.6L24 12l-8.7 1.4L20 20l-6.6-4.7L12 24l-1.4-8.7L4 20l4.7-6.6L0 12l8.7-1.4L4 4l6.6 4.7Z"/></svg>`
const flourish = `<span aria-hidden="true" class="alm-flourish">${star}</span>`
function source({ credit, link }) {
  const label = esc(credit || 'Read source')
  return /^https?:\/\//i.test(link)
    ? `<a rel="noopener noreferrer" target="_blank" href="${esc(link)}">${label}${icon('arrow')}</a>`
    : label
}

// The skyline is a vignette. Only the wheel printed on the page describes the dated sky.
function nightView(canvas) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    dpr = Math.min(2, window.devicePixelRatio || 1)
  if (!w || !h) return
  const width = Math.round(w * dpr),
    height = Math.round(h * dpr)
  if (canvas.width === width && canvas.height === height) return
  canvas.width = width
  canvas.height = height
  const c = canvas.getContext('2d')
  c.scale(dpr, dpr)
  let state = 1593
  const rnd = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296
  function wash(brush, stops) {
    stops.forEach(([i, col]) => brush.addColorStop(i, col))
    return brush
  }
  function shade(x, y, r, col) {
    c.fillStyle = wash(c.createRadialGradient(x, y, 0, x, y, r), [
      [0, col],
      [1, 'transparent'],
    ])
    c.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  const shore = h * 0.925
  c.fillStyle = wash(c.createLinearGradient(0, 0, 0, h), [
    [0, '#050f25'],
    [0.25, '#132e51'],
    [0.58, '#42527c'],
    [0.79, '#c2796b'],
    [0.88, '#ffb95d'],
    [1, '#77444f'],
  ])
  c.fillRect(0, 0, w, h)
  shade(0.11 * w, 0.14 * h, h * 0.52, '#2379ac55')
  shade(0.97 * w, 0.43 * h, h * 0.47, '#663a9450')
  // An oblique band of diffuse stars crosses the sky behind larger pinpoints.
  for (let i = 0; i < w * 1.6; i++) {
    const x = rnd() * w,
      y = (x / w) * h * 0.36 + (rnd() + rnd() + rnd() - 1.7) * h * 0.18
    c.fillStyle = 'rgba(166,193,255,' + rnd() * 0.46 + ')'
    c.fillRect(x, y, 0.42 + rnd(), 0.42 + rnd())
  }
  for (let i = 0; i < (w * h) / 760; i++) {
    const x = w * rnd(),
      y = h * rnd() * 0.8,
      r = 0.22 + 1.28 * Math.pow(rnd(), 5)
    if (r > 1.26) shade(x, y, 9, '#a2bdea59')
    c.fillStyle = ['#fff9d6', '#ffd399', '#c6dffa', '#cbeaff'][i % 4]
    c.globalAlpha = (0.3 + 0.7 * rnd()) * (1 - y / h)
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
  }
  c.globalAlpha = 1
  const unit = Math.max(0.56, Math.min(1.36, h / 820, w / 860))
  function polygon(color, points) {
    c.fillStyle = color
    c.beginPath()
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
    c.closePath()
    c.fill()
  }
  for (let i = 0; i < 55; i++) {
    const x = rnd() * w,
      y = h * (0.56 + 0.28 * rnd()),
      l = unit * (80 + 170 * rnd())
    polygon('#ffb0821f', [x - l, y, x - l * 0.25, y - 9, x, y - 5, x + l, y - 2, x + l * 0.22, y + 3])
  }
  c.fillStyle = wash(c.createLinearGradient(0, shore, 0, h), [
    [0, '#283452'],
    [1, '#080f20'],
  ])
  c.fillRect(0, shore, w, h - shore)
  for (let i = 0; i < w * 0.8; i++) {
    c.fillStyle = rnd() < 0.62 ? '#e8c68838' : '#080d2699'
    c.fillRect(rnd() * w, shore + rnd() * (h - shore), rnd() * 15 + 2, rnd() * 1.3)
  }
  const facades = ['#56435a', '#2c2841', '#14172d', '#090f21']
  for (let layer = 0; layer < 4; layer++) {
    const u = unit * (0.52 + 0.24 * layer),
      base = shore - h * (3 - layer) * 0.035
    const ink = facades[layer]
    for (let x = -20; x < w; ) {
      const a = (17 + rnd() * 26) * u,
        top = base - (19 + 43 * rnd()) * u,
        chimney = x + a * 0.4
      const tower = rnd() < 0.095 && layer < 3
      const high = tower ? top - u * 40 : top
      const peak = high - (tower ? 39 + rnd() * 68 : 8 + rnd() * 12) * u
      c.fillStyle = ink
      c.fillRect(x, high, a + 1, base - high + 0.7)
      polygon(ink, [x - u, high + 1, x + a / 2, peak, x + a + u, high + 1])
      if (tower) {
        c.fillStyle = ink
        c.fillRect(x + a / 2 - 0.5, peak - 10, 1, 13)
        c.fillRect(x + a / 2 - 4, peak - 7, 8, 0.9)
        c.fillRect(x - u * 1.6, high - u * 6, a + 3.2 * u, 9 * u)
      } else {
        c.fillStyle = ink
        c.fillRect(chimney, peak - u, 4.4 * u, high - peak + 2 * u)
        c.fillRect(chimney - u, peak - u, 6.4 * u, 1.95 * u)
      }
      const light = layer < 2 ? '#e49351' : '#ffba56'
      for (let fy = high + 4 * u; fy < base - 7 * u; fy += 10 * u) {
        for (let fx = x + 5 * u; fx < x + a - 5 * u; fx += 8 * u)
          if (rnd() < 0.24) {
            if (layer > 1) shade(fx, fy + 2, 10 * u, '#ffa6452f')
            c.fillStyle = light
            c.fillRect(fx, fy, 1.7 * u, 3.5 * u)
            if (rnd() < 0.4) c.fillRect(fx + 2.5 * u, fy, 1.5 * u, 3.5 * u)
          }
      }
      if (layer === 3 && rnd() < 0.69) {
        const lantern = x + a * rnd()
        shade(lantern, base - 5, 18 * u, '#ff92259f')
        c.fillStyle = '#ffd970'
        c.fillRect(lantern - 1, base - 7, 2, 3)
        for (let i = 0; i < 30; i++) {
          const dy = rnd() * (h - shore)
          c.fillStyle = 'rgba(244,154,71,' + (0.03 + 0.53 * rnd() * (1 - dy / (h - shore))) + ')'
          c.fillRect(lantern + u * (rnd() - 0.5) * (6 + 0.26 * dy), base + dy, u * (2 + 6 * rnd()), 0.9 * u)
        }
      }
      x += a
    }
  }
}

const prefsKey = 'sit-almanack-ink-v1'
function preferences() {
  let shared, night
  try {
    shared = JSON.parse(localStorage.getItem('sit-reader-display-v1'))
    night = localStorage.getItem(prefsKey)
  } catch {}
  return {
    dark: night === null ? !!shared?.dark : night === 'dark',
    motion: shared?.motion || 'turn',
    large: !!shared?.large,
  }
}
function quietFlick(bus) {
  if (!bus?.ctx || bus.ctx.state !== 'running') return
  const { ctx, output } = bus,
    src = ctx.createBufferSource()
  const data = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.27), ctx.sampleRate)
  const wave = data.getChannelData(0)
  let carry = 0
  for (let i = 0; i < wave.length; i++) {
    const at = i / wave.length
    carry = 0.8 * carry + Math.random() - 0.5
    wave[i] = 0.042 * carry * (0.75 + 0.45 * Math.sin(at * 9)) * Math.sin(Math.PI * at) ** 2
  }
  src.buffer = data
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(700, ctx.currentTime)
  filter.frequency.linearRampToValueAtTime(2700, ctx.currentTime + 0.2)
  src.connect(filter).connect(output)
  src.start()
}

// Duplicate just the turning leaf. The two reading areas remain ordinary,
// selectable text, and the next day appears without waiting on animation.
function turnLeaf(page, canvas, forward) {
  const layer = document.createElement('div')
  layer.inert = true
  layer.className = 'alm-turn ' + (forward ? 'alm-forward' : 'alm-backward')
  layer.setAttribute('aria-hidden', 'true')
  const paper = document.createElement('canvas')
  const half = Math.floor(canvas.width / 2)
  if (!half || !canvas.height) return
  paper.width = half
  paper.height = canvas.height
  paper
    .getContext('2d')
    .drawImage(canvas, forward ? half : 0, 0, half, canvas.height, 0, 0, half, canvas.height)
  const old = page.cloneNode(true)
  old.querySelectorAll('[data-alm]').forEach((el) => el.removeAttribute('data-alm'))
  layer.append(paper, old)
  canvas.parentNode.append(layer)
  old.scrollTop = page.scrollTop
  const d = forward ? -1 : 1
  const effect = layer.animate(
    [
      { transform: 'rotateY(0)', filter: 'brightness(1)' },
      {
        transform: 'rotateY(' + d * 56 + 'deg) skewY(' + -1.8 * d + 'deg)',
        filter: 'brightness(1.08)',
        offset: 0.35,
      },
      { transform: 'rotateY(' + d * 101 + 'deg)', filter: 'brightness(.8)', offset: 0.6, opacity: 1 },
      { transform: 'rotateY(' + d * 175 + 'deg)', filter: 'brightness(1)', opacity: 0 },
    ],
    { duration: 470, easing: 'cubic-bezier(.34,.07,.28,1)' },
  )
  old.animate([{ opacity: 1 }, { opacity: 1, offset: 0.37 }, { opacity: 0, offset: 0.53 }, { opacity: 0 }], {
    duration: 470,
    fill: 'forwards',
  })
  effect.onfinish = () => layer.remove()
  return layer
}

function twinkle() {
  return [
    [5, 51],
    [17, 4],
    [81, 7],
    [94, 26],
    [55, 11],
    [12, 25],
    [72, 3],
    [3, 9],
    [96, 45],
    [8, 34],
    [23, 11],
    [30, 6],
    [88, 15],
    [7, 15],
    [92, 60],
    [97, 38],
  ]
    .map(
      ([x, y], i) =>
        `<i aria-hidden="true" class="alm-star" style="left:${x}%;top:${y}%;font-size:${i % 3 === 0 ? 13 : 7}px;animation-delay:${-i * 0.72}s">${star}</i>`,
    )
    .join('')
}
function skyPage(sky) {
  return `<section class="alm-sky"><div class="alm-rubric">${star} The heavens above London ${star}</div>
 <div class="alm-chart">
 <div class="alm-wheel" aria-hidden="true">${sky.diagram || ''}</div>
 <div class="alm-positions">
 <dl>
 <dt>Sun</dt><dd>${esc(sky.sun)}</dd>
 <dt>Moon</dt><dd>${esc(sky.moon)}</dd>
 </dl>
 <p>${esc(sky.phase)}<br>${esc(sky.illumination)} illuminated</p>
 <p>${esc(sky.aspect)}</p>
 </div></div>
 <div class="alm-cite">${esc(sky.note || 'Approximate positions at 00 UT')} · ${source(sky)}</div>
 </section>`
}
function report(news) {
  if (!news) return ''
  return `<section class="alm-news">
 <div class="alm-rubric">News · ${esc(news.date)}</div>
 <h3>${esc(news.title)}</h3>
 <p>${esc(news.text)}</p>
 <div class="alm-cite">${source(news)}</div>
 </section>`
}
export function mountAlmanack({ root, days, selected, bedtime, close, skyDay, newsFor, host }) {
  const prefs = preferences(),
    reduced = matchMedia('(prefers-reduced-motion:reduce)')
  const compact = matchMedia('(max-width:760px)')
  const motion = () => (reduced.matches ? 'still' : prefs.motion)
  let current = selected,
    swipe,
    turn,
    events = false,
    disposed = false
  root.innerHTML = `<style>${style}</style>
 <section class="alm" aria-label="Almanack">
 <canvas class="alm-landscape" aria-hidden="true"></canvas>${twinkle()}
 <div class="alm-mast">
 <h1>${flourish}Almanack${flourish}</h1>
 <div class="alm-options">
 <button type="button" data-alm="night"></button>
 <button type="button" data-alm="close" title="Close Almanack · Esc" aria-label="Close Almanack">${icon('close')}</button>
 </div></div>
 <div class="alm-volume">
 <span class="alm-ribbon" aria-hidden="true"></span>
 <canvas class="alm-paper" aria-hidden="true"></canvas>
 <div class="alm-leaves">
 <article tabindex="0" class="alm-left" aria-label="Will’s day"></article>
 <article tabindex="0" class="alm-right" aria-label="Sky and news"></article>
 </div>
 <div class="alm-foot">
 <button type="button" data-alm="prev" aria-label="Previous day" title="Previous day · ←">${icon('prev')}<span>Previous day</span></button>
 <button type="button" data-alm="events" aria-pressed="false"></button>
 <span class="alm-pagecount"></span>
 <button type="button" data-alm="next" aria-label="Next day" title="Next day · →"><span>Next day</span>${icon('next')}</button>
 </div>
 </div></section>`
  const section = root.querySelector('.alm')
  const $ = (s) => section.querySelector(s)
  const btn = (id) => $('[data-alm="' + id + '"]')
  const canvas = $('.alm-paper'),
    left = $('.alm-left'),
    right = $('.alm-right'),
    leaves = $('.alm-leaves')
  const position = () => days.findIndex((d) => d.index === current)
  const dateCache = new Map()
  const sky = (i) => {
    if (!dateCache.has(i)) dateCache.set(i, skyDay(i))
    return dateCache.get(i)
  }
  const paint = () => paintBinding(canvas, { dark: prefs.dark, single: compact.matches })
  function lighting() {
    section.dataset.paper = prefs.dark ? 'dark' : 'ivory'
    section.classList.toggle('alm-large', prefs.large)
    section.dataset.motion = motion()
    const button = btn('night'),
      label = prefs.dark ? 'Switch to warm paper' : 'Switch to night ink'
    button.innerHTML = icon(prefs.dark ? 'sun' : 'moon')
    button.title = label
    button.setAttribute('aria-label', label)
    button.setAttribute('aria-pressed', String(prefs.dark))
    paint()
  }
  function populate(preserve = false) {
    const old = [leaves, left, right].map((el) => (preserve ? el.scrollTop : 0))
    if (position() < 0) current = days.at(-1)?.index
    const index = position(),
      entry = days[index]
    btn('prev').disabled = index <= 0
    btn('next').disabled = index < 0 || index === days.length - 1
    $('.alm-pagecount').textContent = days.length ? 'Day ' + (index + 1) + ' of ' + days.length : ''
    btn('events').hidden = !entry
    if (!entry) {
      left.innerHTML = '<h2>Will’s day</h2><p>There are no saved days yet.</p>'
      right.replaceChildren()
      return
    }
    const date = sky(current)
    const list = entry.events || []
    const options = days
      .map(
        (day) =>
          `<option value="${esc(day.index)}" ${day.index === current ? 'selected' : ''}>${esc(julianDate(day.index).date)}</option>`,
      )
      .join('')
    const dateLabel = `<div class="alm-rubric">${star} ${esc(date.weekday)} ${star}</div>
  <h2 class="alm-date"><label><span>${esc(date.date)}</span>${icon('down')}<select aria-label="Choose a day" data-alm="day">${options}</select></label></h2>`
    const eventList = `<div class="alm-events">
    <h3>Recorded events</h3>
    ${list.length ? '<ol>' + list.map((event) => '<li>' + esc(event) + '</li>').join('') + '</ol>' : '<p>No events recorded.</p>'}</div>`
    const account = `<div class="alm-account" aria-live="polite"><h3>${entry.live ? 'Today so far' : 'William’s day'}</h3>
   <p>${esc(entry.account)}</p>
   <div class="alm-caption">${entry.live ? '' : entry.pending ? 'Writing…' : entry.engine === 'Offline' ? 'From the day’s events' : esc(entry.engine)}</div>
   <div class="alm-mark">${engraving('quill')}</div>
   ${entry.live ? '<button data-alm="bedtime" type="button">Sleep until morning</button>' : ''}</div>`
    left.innerHTML = dateLabel + (events ? eventList : account)
    right.innerHTML = skyPage(date) + report(newsFor(entry.index))
    btn('events').innerHTML = events ? 'Read account' : 'Events · ' + list.length
    btn('events').setAttribute('aria-pressed', String(events))
    ;[leaves, left, right].forEach((el, i) => {
      el.scrollTop = old[i]
    })
  }
  function go(to) {
    if (to === position() || !days[to]) return
    const forward = to > position()
    const fx = motion()
    turn?.remove()
    if (fx === 'turn') {
      if (!compact.matches) turn = turnLeaf(forward ? right : left, canvas, forward)
      quietFlick(host?.findTone?.())
    }
    const hadFocus = btn('day') === root.getRootNode().activeElement
    current = days[to].index
    events = false
    populate()
    if (hadFocus) btn('day')?.focus({ preventScroll: true })
    if (fx === 'fade' || (compact.matches && fx === 'turn')) {
      leaves.animate(
        [
          { opacity: 0, transform: fx === 'turn' ? 'translateX(' + (forward ? 6 : -6) + '%)' : 'none' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 235, easing: 'ease-out' },
      )
    }
  }
  function key(evt) {
    if (disposed || evt.defaultPrevented || evt.metaKey || evt.altKey || evt.ctrlKey) return false
    if (evt.composedPath()[0]?.matches?.('select,input,textarea')) return false
    if (evt.key === 'ArrowLeft' || evt.key === 'ArrowRight') {
      go(position() + (evt.key === 'ArrowRight' ? 1 : -1))
      return true
    }
    return false
  }
  function click(evt) {
    const act = evt.target.closest('button')?.dataset.alm
    if (act === 'bedtime') return bedtime()
    if (act === 'close') return close()
    if (act === 'night') {
      prefs.dark = !prefs.dark
      try {
        localStorage.setItem(prefsKey, prefs.dark ? 'dark' : 'ivory')
      } catch {}
      lighting()
    }
    if (act === 'prev' || act === 'next') go(position() + (act === 'prev' ? -1 : 1))
    if (act === 'events') {
      events = !events
      const offset = right.scrollTop
      populate()
      right.scrollTop = offset
      if (motion() !== 'still') left.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 170 })
    }
  }
  section.addEventListener('click', click)
  section.addEventListener('change', (e) => {
    if (e.target === btn('day')) go(e.target.selectedIndex)
  })
  section.addEventListener(
    'touchstart',
    (e) => {
      swipe = e.touches.length === 1 && !e.target.closest('a,button,select') ? e.touches[0] : null
    },
    { passive: true },
  )
  section.addEventListener(
    'touchend',
    (e) => {
      if (!swipe || !e.changedTouches.length) return
      const x = e.changedTouches[0].clientX - swipe.clientX,
        y = e.changedTouches[0].clientY - swipe.clientY
      swipe = null
      if (Math.abs(x) > 55 && Math.abs(y) < Math.abs(x) * 0.55) go(position() + (x > 0 ? -1 : 1))
    },
    { passive: true },
  )
  lighting()
  populate()
  const resize = () => {
    if (disposed) return
    paint()
    nightView($('.alm-landscape'))
  }
  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(section)
  observer.observe(canvas)
  compact.addEventListener('change', resize)
  const onMotion = () => {
    section.dataset.motion = motion()
    turn?.remove()
  }
  reduced.addEventListener('change', onMotion)
  if (motion() !== 'still') {
    $('.alm-volume').animate(
      [
        { opacity: 0, transform: motion() === 'turn' ? 'translateY(6%) scale(.94)' : 'none' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: motion() === 'turn' ? 385 : 200, easing: 'cubic-bezier(.2,.76,.22,1)' },
    )
  }
  function cleanup() {
    disposed = true
    observer.disconnect()
    compact.removeEventListener('change', resize)
    reduced.removeEventListener('change', onMotion)
    turn?.remove()
    if (root.contains(section)) root.replaceChildren()
  }
  cleanup.key = key
  cleanup.refresh = () => {
    if (!disposed) populate(true)
  }
  return cleanup
}
