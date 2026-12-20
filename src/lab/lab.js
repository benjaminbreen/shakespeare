import { glyph, icon } from './icons.js'
import { createWorkshop } from './workshop.js'
import { createStreet } from './street.js'
import { atelier } from './stage.js'
import {
  roll,
  eyes,
  build,
  colors,
  options,
  schemes,
  outfits,
  limits,
  redraw,
  clone,
  recipe,
  unpack,
  link,
  castLink,
  castFromLink,
} from '../people.js'
const $ = (id) => document.getElementById(id)
const all = (selector) => Array.from(document.querySelectorAll(selector))
const names = {
  length: 'Face length',
  chin: 'Chin depth',
  lids: 'Eye opening',
  tilt: 'Eye tilt',
  faceWidth: 'Face width',
  nose: 'Nose size',
  jaw: 'Jaw',
  eyes: 'Eye spacing',
  bridge: 'Nose bridge',
  cheeks: 'Cheekbones',
  brow: 'Brow',
  mouth: 'Mouth',
  weather: 'Weathering',
  weight: 'Build',
  stoop: 'Stoop',
  limbs: 'Limb width',
  legs: 'Leg length',
  hairStyle: 'Haircut',
  beard: 'Facial hair',
  hat: 'Headwear',
  hatColor: 'Hat color',
  rank: 'Rank',
  under: 'Under the hat',
  outer: 'Outer layer',
  outerColor: 'Outer layer',
  gear: 'At the belt',
  carry: 'Carrying',
  aid: 'In the other hand',
  badge: 'Livery badge',
  shoes: 'Footwear',
  wear: 'Wear',
  colors0: 'Bodice',
  colors1: 'Sleeves',
  colors2: 'Breeches',
  colors3: 'Trim',
  colors4: 'Hose',
}
const terms = {
  wave: 'Wavy',
  curl: 'Curls',
  coil: 'Tight curls',
  braid: 'Braided',
  recede: 'Receding',
  clean: 'Shaven',
  forehead: 'Coif and forehead cloth',
  longcloak: 'Long cloak',
  copotain: 'Copotain',
  square: 'Square cap',
  broad: 'Broad-brimmed hat',
  kerchief: 'Head kerchief',
  rail: 'Linen rail',
  mantle: 'Cloak over the head',
  knot: 'Porter’s knot',
  tankard: 'Water tankard',
  bill: 'Watchman’s bill',
  startups: 'Startups',
  penner: 'Penner and inkhorn',
  sword: 'Rapier and dagger',
  small: 'Small ruff',
  rolled: 'Rolled up',
  shadow: 'Stubble',
  trunk: 'Trunk hose',
  ties: 'Tied shoes',
  hat: 'Hat',
  felt: 'Felt hat',
  flat: 'Flat cap',
  band: 'Falling band',
  coif: 'Linen coif',
  bonnet: 'Knit cap',
  velvet: 'Velvet doublet',
  doublet: 'Wool doublet',
  jerkin: 'Leather jerkin',
  shirt: 'Work shirt',
  coat: 'Work coat',
  open: 'Open neck',
  gown: 'Gown',
  waistcoat: 'Waistcoat',
}
const title = (s) => s[0].toUpperCase() + s.slice(1)
const dataKey = 'bankside-cast-3'
const game = location.protocol === 'file:' ? 'Shakespeare in Trouble.html' : 'index.html?place=bank'
const seed = () => Math.floor(Math.random() * 2147483647)
function loadRoster(data) {
  if (!Array.isArray(data) || data.length !== roll.length) throw Error('Incomplete cast')
  return roll.map((p) =>
    recipe(
      data.find((d) => d.slot === p.slot),
      true,
    ),
  )
}
let cast = clone(roll),
  selected = 2,
  part = 'body',
  mode = 'line',
  portrait = false
try {
  const saved = JSON.parse(localStorage.getItem(dataKey))
  if (saved) cast = loadRoster(saved)
} catch {}
cast = castFromLink(location.hash) || cast
const imported = unpack(location.hash)
if (imported) {
  selected = roll.findIndex((p) => p.slot === imported.slot)
  cast[selected] = imported
  mode = 'solo'
}
let paused = matchMedia('(prefers-reduced-motion: reduce)').matches,
  timeout
const person = () => cast[selected]
const start = () => Math.floor(selected / 5) * 5
const pins = new Map(),
  past = [],
  future = []
let choices,
  active = 2
function variants() {
  const d = person()
  // Save each alternative as a complete recipe. Editing a candidate can
  // never affect the other four, even with their shared facial seed.
  if (!choices || choices[0].slot !== d.slot) {
    active = 2
    const cuts = outfits(d.female).filter((cut) => cut !== d.outfit)
    let n = Math.floor(Math.random() * cuts.length)
    choices = Array.from({ length: 5 }, (_, i) =>
      i === active ? clone(d) : redraw(d, part, seed(), cuts[n++ % cuts.length]),
    )
  }
  choices[active] = clone(d)
  return choices.map((v, index) => ({
    d: v,
    index,
    title: String.fromCharCode(65 + index),
    subtitle:
      index === active
        ? 'Selected'
        : part === 'body'
          ? v.height + ' cm'
          : part === 'face'
            ? 'Age ' + v.age
            : title(v.outfit),
    selected: index === active,
  }))
}
function choose(i) {
  if (i !== active)
    commit(() => {
      active = i
      cast[selected] = clone(choices[i])
    })
}
function toast(message) {
  $('toast').textContent = message
  $('toast').hidden = false
  clearTimeout(timeout)
  timeout = setTimeout(() => ($('toast').hidden = true), 2300)
}
function edits() {
  $('undo').disabled = !past.length
  $('redo').disabled = !future.length
  $('reset').disabled = JSON.stringify(roll[selected]) === JSON.stringify(person())
}
function record() {
  past.push({ cast: clone(cast), selected, active })
  if (past.length > 64) past.shift()
  future.length = 0
}
function store() {
  try {
    localStorage.setItem(dataKey, JSON.stringify(cast))
  } catch {}
  edits()
}
function move(a, b) {
  if (!a.length) return
  b.push({ cast, selected, active })
  ;({ cast, selected, active } = a.pop())
  refresh()
  store()
}
function commit(fn) {
  record()
  fn()
  refresh()
  store()
}
function select(i) {
  selected = (i + roll.length) % roll.length
  refresh()
}
function mark(button, yes) {
  button.setAttribute('aria-pressed', String(!!yes))
}
function labels({ list, spacing, labelY }) {
  const menu = $('names')
  menu.style.top = labelY + 'px'
  menu.replaceChildren(
    ...list.map(({ index, title, subtitle, selected }) => {
      const b = document.createElement('button')
      b.style.width = spacing + 'px'
      b.innerHTML = '<strong>' + title + '</strong><small>' + subtitle + '</small>'
      mark(b, selected)
      b.onclick = () => {
        if (mode === 'variants') choose(index)
        else if (mode === 'line') select(index)
        else if (mode === 'compare' && !selected) restorePin()
        else swapView()
      }
      b.title =
        mode === 'variants'
          ? 'Keep version ' + title
          : mode === 'line'
            ? 'Edit ' + title
            : mode === 'compare' && !selected
              ? 'Use this version'
              : 'Change framing'
      return b
    }),
  )
}
function restorePin() {
  const copy = pins.get(selected)
  if (copy) commit(() => (cast[selected] = clone(copy)))
  else toast('Pin a version to reuse its settings')
}
function turned(deg) {
  $('front').querySelector('span').textContent = deg ? deg + '° · Reset' : 'Drag to turn'
}
let stage
try {
  stage = atelier(
    labels,
    (row) => {
      if (mode === 'line') select(row.index)
      if (mode === 'variants') choose(row.index)
    },
    turned,
  )
} catch (e) {
  $('error').hidden = false
  $('error').textContent =
    'The fitting room needs WebGL 2. Open it in a browser with hardware acceleration enabled.'
  throw e
}
function draw() {
  const d = person()
  const pinned = pins.get(selected)
  const subject = (d, index) => ({ d, index, title: d.name, subtitle: d.job, selected: index === selected })
  let list = [subject(d, selected)]
  if (mode === 'line') {
    list = cast.slice(start(), start() + 5).map((d, i) => subject(d, i + start()))
  } else if (mode === 'variants') {
    list = variants()
  } else if (mode === 'compare') {
    list = [
      {
        d: pinned || d,
        original: !pinned,
        title: pinned ? 'Pinned' : 'Original',
        subtitle: pinned ? d.name : 'First prototype',
        selected: false,
      },
      { ...list[0], title: 'Current', subtitle: d.name },
    ]
  }
  stage.setGroup(list, {
    portrait,
    paused,
    selected: mode === 'line' ? selected : mode === 'variants' ? active : -1,
    motion: $('motion').value,
    light: $('light').value,
  })
  $('try').href = game + link(d)
}
let street, workshop
function refresh() {
  const inStreet = mode === 'street'
  document.body.classList.toggle('inStreet', inStreet)
  const work = mode === 'workshop'
  document.body.classList.toggle('inWorkshop', work)
  stage.suspend(inStreet || work)
  if (work) {
    street?.leave()
    workshop ??= createWorkshop({
      toast,
      saveFile,
      selectActor(i) {
        selected = i
        $('try').href = game + link(person())
      },
      edit() {
        setMode('solo')
      },
    })
    workshop.enter(cast, selected)
    $('try').href = game + link(person())
    all('[data-mode]').forEach((b) => mark(b, b.dataset.mode === mode))
    return
  }
  workshop?.leave()
  if (inStreet) {
    street ??= createStreet({
      toast,
      saveFile,
      choose(i) {
        selected = i
        refresh()
      },
      edit() {
        setMode('solo')
      },
    })
    street.enter(cast, selected)
    $('try').href = game + link(person())
    all('[data-mode]').forEach((b) => mark(b, b.dataset.mode === mode))
    return
  }
  street?.leave()
  const d = person()
  $('name').textContent = d.name
  $('trade').textContent = d.job
  all('[data-mode]').forEach((b) => mark(b, b.dataset.mode === mode))
  all('[data-part]').forEach((b) => mark(b, b.dataset.part === part))
  $('castnav').hidden = mode === 'compare'
  $('comp').hidden = mode !== 'compare'
  $('shuffle').hidden = mode !== 'line' && mode !== 'variants'
  $('shuffle').title =
    mode === 'variants'
      ? 'Keep your selection and draw four new alternatives'
      : 'Vary all five figures • undo with ⌘Z'
  $('shuffle').querySelector('span').textContent = mode === 'variants' ? 'New four' : 'Vary group'
  $('number').textContent =
    mode === 'line'
      ? 'Group 0' + (start() / 5 + 1) + ' / 03'
      : 'Figure ' + String(selected + 1).padStart(2, '0') + ' / 15'
  $('company').textContent = mode === 'line' ? ['The Wharf', 'At the Crow', 'Downriver'][start() / 5] : d.name
  if (mode === 'variants') {
    $('number').textContent = 'Pick one'
    $('company').textContent = part === 'body' ? 'Builds' : part === 'face' ? 'Faces' : 'Clothes'
  }
  mark($('old'), !pins.has(selected))
  $('freeze').innerHTML = icon('pin') + (pins.has(selected) ? 'Update pin' : 'Pin current')
  mark($('full'), !portrait)
  mark($('heads'), portrait)
  $('pause').innerHTML = icon(paused ? 'play' : 'pause')
  $('pause').setAttribute('aria-label', paused ? 'Resume movement' : 'Pause movement')
  $('sun').innerHTML = glyph($('light').value === 'day' ? 'sun' : $('light').value)
  $('random').innerHTML = icon('dice') + 'Vary ' + (part === 'dress' ? 'clothing' : part)
  editor()
  edits()
  draw()
}
function range(k) {
  const [lo, hi] = limits(k)
  const val = person()[k]
  return (
    '<label class="range">' +
    (names[k] || title(k)) +
    '<input aria-label="' +
    (names[k] || title(k)) +
    '" data-key="' +
    k +
    '" type="range" min="' +
    lo +
    '" max="' +
    hi +
    '" step="' +
    (hi > 1 ? 1 : 0.01) +
    '" value="' +
    val +
    '"><output></output></label>'
  )
}
function display(input) {
  const k = input.dataset.key,
    v = +input.value
  input.style.setProperty('--value', (100 * (v - input.min)) / (input.max - input.min) + '%')
  input.nextElementSibling.textContent =
    k === 'age'
      ? v
      : k === 'height'
        ? v + ' cm'
        : k === 'wear'
          ? Math.round(100 * v) + '%'
          : (v > 0 ? '+' : '') + Math.round(100 * v)
}
function dropdown(k, list = options[k]) {
  return (
    '<label>' +
    (names[k] || title(k)) +
    '<select data-key="' +
    k +
    '">' +
    list
      .map(
        (term) =>
          '<option value="' +
          term +
          '" ' +
          (person()[k] === term ? 'selected' : '') +
          '>' +
          (terms[term] || title(term)) +
          '</option>',
      )
      .join('') +
    '</select></label>'
  )
}
function color(key) {
  return key.startsWith('colors') ? person().colors[+key.slice(-1)] : person()[key]
}
function tint(key, paint) {
  if (key.startsWith('colors')) person().colors[+key.slice(-1)] = paint
  else person()[key] = paint
}
function swatch(k, label = names[k] || title(k)) {
  const palette = colors[k] || colors.dye
  return (
    '<div class="row">' +
    label +
    '<div class="swatches">' +
    palette
      .filter((v, i) => palette.length < 10 || [0, 2, 4, 5, 7, 10, 12, 14].includes(i))
      .map(
        (v) =>
          '<button title="' +
          label +
          ' ' +
          v +
          '" aria-label="' +
          label +
          ' ' +
          v +
          '" data-tint="' +
          k +
          '" data-hex="' +
          v +
          '" style="--paint:' +
          v +
          '" aria-pressed="' +
          (color(k) === v) +
          '"></button>',
      )
      .join('') +
    '<span class="chip" style="--paint:' +
    color(k) +
    '"><input type="color" value="' +
    color(k) +
    '" data-key="' +
    k +
    '" title="Custom ' +
    label.toLowerCase() +
    '" aria-label="Custom ' +
    label.toLowerCase() +
    '"></span></div></div>'
  )
}
const section = (heading) => '<h3>' + heading + '</h3>'
function editor() {
  const d = person()
  let html
  if (part === 'body') {
    html =
      section('Proportions') +
      build.slice(0, 5).map(range).join('') +
      section('Limbs & carriage') +
      ['limbs', 'legs', 'stoop'].map(range).join('')
  } else if (part === 'face') {
    html =
      section('Appearance') +
      range('age') +
      swatch('skin') +
      swatch('iris') +
      dropdown('hairStyle') +
      swatch('hair') +
      (d.female ? '' : dropdown('beard')) +
      section('Features') +
      eyes.map(range).join('')
  } else {
    html =
      section('Cut & layers') +
      dropdown('rank') +
      dropdown('outfit', outfits(d.female)) +
      dropdown('sleeves') +
      dropdown('collar') +
      dropdown('hat') +
      dropdown('under') +
      dropdown('outer') +
      dropdown('apron') +
      (d.female ? '' : dropdown('breeches')) +
      dropdown('shoes') +
      dropdown('gear') +
      dropdown('carry') +
      dropdown('aid') +
      dropdown('badge') +
      range('wear') +
      section('Cloth & dyes') +
      '<div class="palettes">' +
      schemes(d.outfit)
        .map(
          (colors, i) =>
            '<button data-scheme="' +
            i +
            '" title="Palette ' +
            (i + 1) +
            '" aria-label="Palette ' +
            (i + 1) +
            '">' +
            colors.map((v) => '<span style="background:' + v + '"></span>').join('') +
            '</button>',
        )
        .join('') +
      '</div>' +
      swatch('colors0', d.female ? 'Bodice' : 'Body') +
      swatch('colors1') +
      swatch('colors2', d.female ? 'Skirt' : 'Breeches') +
      swatch('colors3') +
      swatch('colors4') +
      (['none', 'coif'].includes(d.hat) ? '' : swatch('hatColor')) +
      (d.outer === 'none' ? '' : swatch('outerColor'))
  }
  $('fields').innerHTML = html
  for (const el of all('#fields input')) {
    const k = el.dataset.key
    let changing = false
    if (el.type === 'range') display(el)
    el.oninput = () => {
      if (!changing) record()
      changing = true
      if (el.type === 'range') {
        d[k] = +el.value
        display(el)
      } else {
        tint(k, el.value)
        el.parentNode.style.setProperty('--paint', el.value)
        all('[data-tint="' + k + '"]').forEach((b) => mark(b, b.dataset.hex === el.value))
      }
      $('try').href = game + link(d)
      edits()
      requestDraw()
    }
    el.onchange = () => {
      changing = false
      store()
    }
  }
  for (const el of all('#fields select'))
    el.onchange = () =>
      commit(() => {
        d[el.dataset.key] = el.value
        if (el.dataset.key === 'outfit') d.colors = schemes(d.outfit)[0]
      })
  for (const b of all('[data-tint]')) b.onclick = () => commit(() => tint(b.dataset.tint, b.dataset.hex))
  for (const b of all('[data-scheme]'))
    b.onclick = () => commit(() => (d.colors = schemes(d.outfit)[+b.dataset.scheme]))
}
let queued = false
function requestDraw() {
  if (queued) return
  queued = true
  requestAnimationFrame(() => {
    queued = false
    draw()
  })
}
function setMode(key) {
  if (mode !== key) choices = null
  mode = key
  refresh()
}
function swapView() {
  portrait = !portrait
  refresh()
}
all('[data-mode]').forEach((b) => (b.onclick = () => setMode(b.dataset.mode)))
all('[data-part]').forEach(
  (b) =>
    (b.onclick = () => {
      if (part !== b.dataset.part) choices = null
      part = b.dataset.part
      $('editor').scrollTop = 0
      if (part === 'face') portrait = true
      if (part === 'body' || part === 'dress') portrait = false
      refresh()
    }),
)
$('prev').onclick = () => select(selected - (mode === 'line' ? 5 : 1))
$('next').onclick = () => select(selected + (mode === 'line' ? 5 : 1))
$('back').onclick = () => select(selected - 1)
$('forward').onclick = () => select(selected + 1)
$('heads').onclick = () => {
  portrait = true
  refresh()
}
$('full').onclick = () => {
  portrait = false
  refresh()
}
$('freeze').onclick = () => {
  pins.set(selected, clone(person()))
  refresh()
  toast('Pinned ' + person().name + ' on the left')
}
$('old').onclick = () => {
  pins.delete(selected)
  refresh()
}
$('pause').onclick = () => {
  paused = !paused
  refresh()
}
$('ccw').onclick = () => stage.turn(-1)
$('cw').onclick = () => stage.turn(1)
$('front').onclick = () => stage.turn(0)
$('light').onchange = refresh
$('motion').onchange = () => {
  paused = false
  refresh()
}
$('random').onclick = () => commit(() => (cast[selected] = redraw(person(), part, seed())))
$('again').onclick = () => commit(() => (cast[selected] = redraw(person(), 'all', seed())))
$('shuffle').onclick = () =>
  mode === 'variants'
    ? ((choices = null), refresh())
    : commit(() => {
        for (let i = start(); i < start() + 5; i++) cast[i] = redraw(cast[i], 'all', seed())
      })
$('undo').onclick = () => move(past, future)
$('redo').onclick = () => move(future, past)
$('reset').onclick = () => commit(() => (cast[selected] = clone(roll[selected])))
$('sources').onclick = () => $('notes').showModal()
$('dismiss').onclick = () => $('notes').close()
function saveFile(blob, filename) {
  if (!blob) return toast('Unable to write file')
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 15000)
}
function menu(open) {
  $('exports').hidden = !open
  $('save').setAttribute('aria-expanded', String(open))
}
$('save').onclick = () => menu($('exports').hidden)
document.addEventListener('click', (e) => {
  if (!e.target.closest('#save')) menu(false)
})
$('statures').onclick = () => stage.sheet(cast, true).toBlob((blob) => saveFile(blob, 'Bankside-Cast.png'))
$('sheet').onclick = () => stage.sheet(cast).toBlob((blob) => saveFile(blob, 'Bankside-Portraits.png'))
$('picture').onclick = () =>
  (mode === 'workshop' ? workshop.capture() : mode === 'street' ? street.capture() : stage.capture()).toBlob(
    (blob) => saveFile(blob, 'Bankside-' + person().name + '-' + mode + '.png'),
  )
function exportJSON(data, name) {
  saveFile(
    new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
    'Bankside-' + name + '.json',
  )
}
$('out').onclick = () => exportJSON(person(), person().name)
$('allOut').onclick = () => exportJSON(cast, 'Cast')
$('atRose').onclick = () =>
  window.open(
    (location.protocol === 'file:' ? 'The Rose.html' : 'rose.html') + link(person()),
    '_blank',
    'noopener',
  )
$('companyWalk').onclick = () => window.open(game + castLink(cast), '_blank', 'noopener')
$('restore').onclick = () => {
  commit(() => {
    cast = clone(roll)
    choices = null
  })
  toast('Restored the starting cast. Undo to go back.')
}
$('in').onclick = () => $('file').click()
$('file').onchange = async (e) => {
  const file = e.target.files[0]
  e.target.value = ''
  if (!file) return
  try {
    if (file.size > 250000) throw Error('File too large')
    const data = JSON.parse(await file.text())
    if (Array.isArray(data)) {
      const roster = loadRoster(data)
      commit(() => (cast = roster))
      toast('Loaded the whole cast')
    } else {
      const d = recipe(data, true)
      commit(() => {
        selected = roll.findIndex((x) => x.slot === d.slot)
        cast[selected] = d
      })
      toast('Loaded ' + d.name)
    }
  } catch {
    toast('Choose a character or cast JSON saved in this lab.')
  }
}
window.addEventListener('keydown', (e) => {
  if ($('notes').open || $('lineEditor')?.open) return
  if (
    !e.metaKey &&
    !e.ctrlKey &&
    !e.altKey &&
    !/INPUT|SELECT/.test(e.target.tagName) &&
    /^Digit[1-6]$/.test(e.code)
  ) {
    setMode(['line', 'solo', 'compare', 'variants', 'street', 'workshop'][+e.code.slice(-1) - 1])
    return
  }
  if (mode === 'street' || mode === 'workshop') {
    if (e.key === 'Escape') menu(false)
    return
  }
  if ((e.metaKey || e.ctrlKey) && e.code === 'KeyZ') {
    e.preventDefault()
    $(e.shiftKey ? 'redo' : 'undo').click()
    return
  }
  if (e.metaKey || e.ctrlKey || e.altKey) return
  if (e.key === 'Escape') menu(false)
  if (/INPUT|SELECT/.test(e.target.tagName)) return
  if (e.code === 'Space' && e.target.matches('button:focus-visible')) return
  const hit = {
    ArrowLeft: 'back',
    ArrowRight: 'forward',
    Space: 'pause',
    Digit0: 'front',
    KeyF: portrait ? 'full' : 'heads',
  }[e.code]
  if (hit) {
    e.preventDefault()
    $(hit).click()
  }
})
if (
  location.hash === '#street' ||
  new URLSearchParams(location.search).has('street') ||
  document.body.hasAttribute('data-street')
)
  mode = 'street'
if (
  location.hash === '#workshop' ||
  new URLSearchParams(location.search).has('workshop') ||
  document.body.hasAttribute('data-workshop')
)
  mode = 'workshop'
refresh()
