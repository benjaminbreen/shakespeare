// Every adjustable part of the camera, figures, light and picture lives here.
// Game code reads plain values from S, for example S.camera.fov. The menu,
// the address bar and window.gameSettings all change them through settings.set.
const range = (key, label, value, min, max, step, help, more = {}) => ({
  key,
  label,
  type: 'range',
  value,
  min,
  max,
  step,
  help,
  ...more,
})
const choice = (key, label, value, options, help, more = {}) => ({
  key,
  label,
  type: 'select',
  value,
  options,
  help,
  ...more,
})
const toggle = (key, label, value, help, more = {}) => ({ key, label, type: 'toggle', value, help, ...more })
const rebuilt = { reload: true }

export const groups = [
  {
    id: 'camera',
    title: 'Camera',
    note: 'How the view follows Will, and how it frames a conversation.',
    items: [
      choice(
        'camera.style',
        'Camera style',
        'guided',
        [
          ['behind', 'Behind Will'],
          ['above', 'From above'],
          ['guided', 'Walks with you'],
        ],
        'From above stands higher and farther back. Zoom out past the farthest distance and it climbs over the rooftops. Walks with you turns to follow the way Will goes, and stands higher where the street is wide. The comma and full stop keys step through these too.',
      ),
      range('camera.fov', 'Field of view', 53, 40, 70, 1, 'Wider shows more of the street.', { unit: '°' }),
      range('camera.distance', 'Following distance', 3.93, 1.62, 5.44, 0.01, 'The mouse wheel changes this too.', {
        unit: ' m',
      }),
      choice(
        'camera.walls',
        'Against a wall',
        'pull',
        [
          ['pull', 'Pull in'],
          ['swing', 'Swing round'],
        ],
        'Pull in keeps your direction. Swing round also allows a small turn to clear an obstacle.',
      ),
      choice(
        'camera.closeUp',
        'When there is no room',
        'fade',
        [
          ['fade', 'Hide Will'],
          ['eyes', 'See through Will’s eyes'],
        ],
        'What the camera does when it cannot stay far enough away.',
      ),
      range('camera.minimum', 'Closest following distance', 0.85, 0.85, 2.4, 0.05, 'Nearer than this, the view changes.', {
        unit: ' m',
      }),
      range('camera.talkDistance', 'Conversation distance', 2.5, 1, 3.6, 0.05, 'Distance from the speaker.', {
        unit: ' m',
      }),
      range('camera.talkLens', 'Conversation lens', 28, 20, 45, 1, 'A narrow lens flattens the face.', { unit: '°' }),
      range('camera.talkHeight', 'Speaker’s place in the frame', 0.42, 0, 0.7, 0.01, 'Higher keeps the face clear of the text.'),
      toggle('camera.runWiden', 'Widen the view when running', true, ''),
      choice(
        'camera.knocks',
        'Shake on a hard knock',
        'full',
        [
          ['full', 'Full'],
          ['gentle', 'Gentle'],
          ['off', 'Off'],
        ],
        'When Will runs into a wall or lands hard. Full gives none if your system asks for reduced motion.',
      ),
      range('camera.sensitivity', 'Look sensitivity', 1, 0.4, 2.5, 0.05, 'Drag and touch speed.', { unit: '×' }),
      toggle('camera.invertY', 'Invert vertical look', false, ''),
    ],
  },
  {
    id: 'figures',
    title: 'Figures',
    note: 'How people are modelled. A change here rebuilds everyone, so the walk reloads.',
    items: [
      choice(
        'figures.streetFaces',
        'Street faces',
        'fine',
        [
          ['fine', 'Fine'],
          ['coarse', 'Coarse'],
        ],
        'Fine gives the people of Cheapside the same face detail as Will.',
        rebuilt,
      ),
      choice(
        'figures.eyes',
        'Eyes',
        'forward',
        [
          ['forward', 'Set forward'],
          ['surface', 'Follow the cheek'],
        ],
        'Set forward stops the eyes pointing outward.',
        rebuilt,
      ),
      choice(
        'figures.hair',
        'Hair',
        'strands',
        [
          ['strands', 'Fine strands'],
          ['locks', 'Thick locks'],
        ],
        '',
        rebuilt,
      ),
      choice(
        'figures.faceHair',
        'Brows and beards',
        'soft',
        [
          ['soft', 'Soft'],
          ['bold', 'Bold'],
        ],
        'Soft blends brows, moustache and beard into the skin.',
        rebuilt,
      ),
      range('figures.skinDetail', 'Colour in the face', 1, 0, 1.6, 0.05, 'Red in cheeks, nose and ears. Shade under the jaw.', {
        ...rebuilt,
        unit: '×',
      }),
      choice(
        'figures.build',
        'Cut of the clothes',
        'tailored',
        [
          ['tailored', 'Tailored'],
          ['padded', 'Padded'],
        ],
        'Tailored narrows the shoulders, shapes the doublet front and slims the shoes.',
        rebuilt,
      ),
      choice(
        'figures.ruff',
        'Ruffs',
        'setts',
        [
          ['setts', 'Layered folds'],
          ['zigzag', 'Single pleat'],
        ],
        '',
        rebuilt,
      ),
      toggle('figures.folds', 'Gathers at elbow and wrist', true, '', rebuilt),
      choice(
        'figures.hats',
        'Hats',
        'smooth',
        [
          ['smooth', 'Rounded'],
          ['plain', 'Plain'],
        ],
        '',
        rebuilt,
      ),
      range('figures.armRest', 'Arms away from the body', 0.55, 0.2, 1.2, 0.05, 'Changes at once. 1 is the old pose.', {
        unit: '×',
      }),
      range('figures.fingerCurl', 'Curl of the fingers', 0.6, 0, 1, 0.05, 'A resting hand curls. 0 is the old straight hand.', rebuilt),
    ],
  },
  {
    id: 'motion',
    title: 'Movement',
    note: 'How people stand, look and speak, and small movement in the street. These change at once.',
    items: [
      range('motion.headLook', 'Will’s head follows the view', 1, 0, 1.5, 0.05, 'At 0 he looks straight ahead.', { unit: '×' }),
      range('motion.notice', 'Passers-by look at Will', 1, 0, 1.5, 0.05, '', { unit: '×' }),
      range('motion.lids', 'Eyelids at rest', 0.12, 0, 0.35, 0.01, 'Higher lowers the upper lid. 0 is wide open.'),
      toggle('motion.glances', 'Eyes hold and jump', true, 'Off returns the slow drift from side to side and the regular blink.'),
      choice(
        'motion.speech',
        'Mouth when speaking',
        'words',
        [
          ['words', 'Follows the words'],
          ['steady', 'Steady'],
        ],
        'Follows the words opens for each syllable and rests at commas and stops.',
      ),
      range('motion.stance', 'Weight on one leg', 1, 0, 1.5, 0.05, 'How far a standing figure settles onto one hip.', { unit: '×' }),
      toggle('motion.habits', 'Idle habits', true, 'Left standing, Will looks round, touches his satchel or his beard.'),
      range('motion.lean', 'Lean into runs and turns', 1, 0, 2, 0.05, '', { unit: '×' }),
      range('motion.satchel', 'Satchel swing', 1, 0, 2, 0.05, '', { unit: '×' }),
      range('motion.dust', 'Dust and splashes underfoot', 1, 0, 2, 0.05, 'Dust on dry ground when running or landing. Splashes in rain.', {
        unit: '×',
      }),
      range('motion.signs', 'Hanging signs sway', 1, 0, 2, 0.05, '', { unit: '×' }),
      range('motion.birds', 'Pigeons take fright', 1, 0, 2, 0.05, 'How near Will can come before they fly.', { unit: '×' }),
    ],
  },
  {
    id: 'look',
    title: 'Skin & cloth',
    note: 'Surface finish. These change at once.',
    items: [
      range('look.skinTone', 'Skin colour strength', 0.86, 0.5, 1.2, 0.01, 'Lower is paler and less orange.', { unit: '×' }),
      range('look.skinGlow', 'Skin highlight', 1, 0, 1, 0.05, 'Shine on forehead, nose and knuckles.'),
      range('look.eyeWhite', 'Whites of the eyes', 0.83, 0.5, 1.1, 0.01, ''),
      range('look.catchlight', 'Light in the eyes', 0.8, 0, 2, 0.05, '', { unit: '×' }),
      range('look.eyesIn', 'Turn the eyes inward', 0.3, 0, 1, 0.05, 'Brings both irises a little toward the nose.'),
      range('look.velvet', 'Velvet sheen', 1.05, 0, 2, 0.05, '', { unit: '×' }),
      range('look.leather', 'Leather shine', 1.55, 0, 2, 0.05, '', { unit: '×' }),
      range('look.metal', 'Buttons and buckles', 0.95, 0, 2, 0.05, '', { unit: '×' }),
      range('look.weave', 'Cloth weave', 1.5, 0, 3, 0.1, 'The woven texture seen close up.', { unit: '×' }),
      range('look.creases', 'Shade in the folds', 0.95, 0, 1.6, 0.05, 'Darkening under arms, ruff and skirts.', { unit: '×' }),
      range('look.hairGloss', 'Hair gloss', 1.05, 0, 2, 0.05, '', { unit: '×' }),
    ],
  },
  {
    id: 'light',
    title: 'Light & weather',
    note: 'Sun, sky, lanterns and bad weather. These change at once.',
    items: [
      range('light.dayLength', 'Length of a day', 60, 0, 180, 5, 'Minutes of play for one day in London. At 0 the hour moves only when Will works, trades or sleeps.', {
        unit: ' min',
      }),
      range('light.sun', 'Sunlight', 1, 0.4, 1.6, 0.05, '', { unit: '×' }),
      range('light.sky', 'Light from the sky', 1, 0.4, 1.6, 0.05, 'Fills the shadows.', { unit: '×' }),
      range('light.shadowSoftness', 'Shadow softness', 2.7, 1, 7, 0.1, ''),
      range('light.overcast', 'Grey sky in rain and mist', 1, 0, 1, 0.05, 'At 0 the sky stays blue in bad weather.'),
      range('light.haze', 'Haze', 1, 0.3, 2, 0.05, 'Thickness of the air over distance.', { unit: '×' }),
      range('light.nightDark', 'Darkness at night', 0.65, 0, 0.8, 0.05, 'How far the moonlit street dims.'),
      range('light.lamps', 'Lantern and candle strength', 1.7, 0, 3, 0.1, '', { unit: '×' }),
      range('light.lampReach', 'Lantern reach', 7.5, 3, 12, 0.5, '', { unit: ' m' }),
      range('light.pools', 'Pools of light on the ground', 1, 0, 1.6, 0.05, 'How much of the street the lanterns light.', { unit: '×' }),
      range('light.flare', 'Glow around flames', 0.6, 0, 1.5, 0.05, '', { unit: '×' }),
      range('light.flicker', 'Flicker of flames', 1, 0, 2, 0.05, 'Lanterns and candles waver.', { unit: '×' }),
      range('light.windows', 'Light from windows at night', 1, 0, 2, 0.05, 'Warm light on the street outside lit windows.', {
        unit: '×',
      }),
    ],
  },
  {
    id: 'picture',
    title: 'Picture',
    note: 'The finishing pass over each frame, and the cost of drawing it.',
    items: [
      choice(
        'picture.quality',
        'Graphics',
        'fine',
        [
          ['fine', 'Fine detail'],
          ['light', 'Lighter'],
        ],
        'Lighter skips the finishing pass and draws fewer pixels.',
      ),
      range('picture.scale', 'Sharpness', 1, 0.5, 1, 0.05, 'Lower draws fewer pixels.', { unit: '×' }),
      toggle('picture.steady', 'Hold the pace', true, 'Draws fewer pixels while frames run slow, and restores them when there is room.'),
      choice(
        'picture.shadowDetail',
        'Shadow detail',
        'auto',
        [
          ['auto', 'Automatic'],
          ['1024', 'Low'],
          ['2048', 'Medium'],
          ['3072', 'High'],
        ],
        '',
      ),
      range('picture.exposure', 'Brightness', 1, 0.6, 1.5, 0.01, '', { unit: '×' }),
      range('picture.contrast', 'Contrast', 1, 0, 2, 0.05, '', { unit: '×' }),
      range('picture.saturation', 'Colour', 1, 0.5, 1.5, 0.01, '', { unit: '×' }),
      range('picture.shade', 'Shade in corners', 1, 0, 1.6, 0.05, 'Soft darkening where surfaces meet.', { unit: '×' }),
      range('picture.shafts', 'Sun shafts', 1, 0, 2, 0.05, '', { unit: '×' }),
      range('picture.bloom', 'Bloom', 1, 0, 2.5, 0.05, 'Glow around bright windows and lamps.', { unit: '×' }),
      toggle('picture.reflections', 'Reflections on wet paving', true, ''),
      range('picture.focus', 'Soft background in conversation', 1, 0, 2, 0.05, 'Blurs what lies behind the speaker. 0 keeps everything sharp.', {
        unit: '×',
      }),
      range('picture.vignette', 'Dark corners', 1, 0, 2.5, 0.05, '', { unit: '×' }),
      range('picture.grain', 'Film grain', 1, 0, 3, 0.1, '', { unit: '×' }),
    ],
  },
  {
    id: 'interface',
    title: 'General',
    note: 'Presets, and the look of this menu and of the Travel, Guide and conversation panels.',
    items: [
      choice(
        'interface.theme',
        'Menu theme',
        'overlay',
        [
          ['overlay', 'Overlay'],
          ['candle', 'Candle'],
          ['paper', 'Paper'],
        ],
        'Overlay sits over the street like the game’s own signs. Candle darkens the screen to one flame. Paper is a printed sheet filled in by hand.',
      ),
      choice(
        'interface.labels',
        'Name things under the pointer',
        'full',
        [
          ['full', 'Name and note'],
          ['name', 'Name only'],
          ['off', 'Off'],
        ],
        'Point at a book, a plant, food or a person to see what it is. Click to keep the note open and follow its link.',
      ),
      range('interface.glow', 'Glow round things worth noticing', 1, 0, 1.4, 0.1, 'The light round what the Observe key would act on. Press F with nothing by you and Will looks about for more.', { unit: '×' }),
      toggle('interface.voices', 'Spoken voices', true, 'Will speaks his ideas aloud, and the street sellers cry their wares. Most other talk is shown in writing only, until it is recorded again.'),
      toggle('interface.rest', 'Clear the screen while the pointer rests', true, 'The buttons and the Notebook leave the picture when the pointer is still, and come back when it moves. The crow and the compass stay.'),
      range('interface.textSize', 'Text size', 1, 0.85, 1.3, 0.05, '', { unit: '×' }),
      toggle('interface.hints', 'Explain each setting', true, 'Shows a line about the setting under the pointer.'),
    ],
  },
]

// Named sets. Each lists only what differs from the defaults.
export const presets = {
  recommended: { label: 'Recommended', values: {} },
  classic: {
    label: 'As before',
    values: {
      'camera.style': 'behind',
      'camera.talkDistance': 1.8,
      'camera.talkLens': 41,
      'camera.talkHeight': 0.2,
      'figures.streetFaces': 'coarse',
      'figures.eyes': 'surface',
      'figures.hair': 'locks',
      'figures.faceHair': 'bold',
      'figures.skinDetail': 0,
      'figures.build': 'padded',
      'figures.ruff': 'zigzag',
      'figures.folds': false,
      'figures.hats': 'plain',
      'figures.armRest': 1,
      'figures.fingerCurl': 0,
      'motion.headLook': 0,
      'motion.notice': 0,
      'motion.lids': 0.02,
      'motion.glances': false,
      'motion.speech': 'steady',
      'motion.stance': 0,
      'motion.dust': 0,
      'motion.signs': 0,
      'light.flicker': 0,
      'light.windows': 0,
      'picture.focus': 0,
      'look.skinTone': 1,
      'look.skinGlow': 0.45,
      'look.eyeWhite': 0.7,
      'look.catchlight': 1,
      'look.eyesIn': 0,
      'look.velvet': 0,
      'look.leather': 0,
      'look.metal': 0,
      'look.weave': 1,
      'look.creases': 0,
      'look.hairGloss': 1,
      'light.overcast': 0,
      'light.nightDark': 0,
      'light.lamps': 1,
      'light.lampReach': 5,
      'light.pools': 0,
      'light.flare': 1,
    },
  },
  cinema: {
    label: 'Playhouse',
    values: {
      'camera.fov': 46,
      'camera.talkLens': 24,
      'camera.talkDistance': 2.9,
      'light.nightDark': 0.6,
      'picture.contrast': 1.25,
      'picture.bloom': 1.5,
      'picture.vignette': 1.6,
      'picture.grain': 1.6,
      'picture.shafts': 1.4,
    },
  },
  light: {
    label: 'Lighter machine',
    values: {
      'picture.quality': 'light',
      'picture.scale': 0.8,
      'picture.shadowDetail': '2048',
      'figures.streetFaces': 'coarse',
    },
  },
}

const items = new Map()
for (const g of groups) for (const item of g.items) items.set(item.key, item)

export const S = {}
for (const [key, item] of items) {
  const [group, name] = key.split('.')
  ;(S[group] ||= {})[name] = item.value
}

const storeKey = 'shakespeare-settings-1'
// What the figures on screen were built with. A difference means a reload.
const built = {}
const listeners = new Set()
const has = typeof window !== 'undefined'
function clean(item, value) {
  if (item.type === 'toggle') return value === true || value === 'true' || value === '1' || value === 1 || value === 'on'
  if (item.type === 'select') {
    const found = item.options.find(([v]) => v === String(value))
    return found ? found[0] : undefined
  }
  const n = Number(value)
  if (!Number.isFinite(n)) return undefined
  const stepped = item.min + Math.round((Math.min(item.max, Math.max(item.min, n)) - item.min) / item.step) * item.step
  return +Math.min(item.max, stepped).toFixed(4)
}
const read = (key) => {
  const [group, name] = key.split('.')
  return S[group][name]
}
function write(key, value) {
  const [group, name] = key.split('.')
  S[group][name] = value
}
function save() {
  if (!has) return
  const changed = {}
  for (const [key, item] of items) if (read(key) !== item.value) changed[key] = read(key)
  try {
    if (Object.keys(changed).length) localStorage.setItem(storeKey, JSON.stringify(changed))
    else localStorage.removeItem(storeKey)
  } catch {
    // Private windows may refuse storage. The settings still hold for this visit.
  }
}
function assign(key, value, quiet) {
  const item = items.get(key)
  if (!item) return { ok: false, error: 'No setting called ' + key }
  const next = clean(item, value)
  if (next === undefined) return { ok: false, error: 'Not a valid value for ' + key + ': ' + value }
  const before = read(key)
  if (before !== next) {
    write(key, next)
    if (!quiet) for (const fn of listeners) fn(key, next, before)
  }
  return { ok: true, key, value: next, reload: !!item.reload && next !== built[key] }
}

// Values saved in this browser, then any given in the address:
// ?set=camera.fov=60;light.nightDark=0.6
if (has) {
  try {
    const saved = JSON.parse(localStorage.getItem(storeKey) || '{}')
    for (const [key, value] of Object.entries(saved)) assign(key, value, true)
  } catch {
    // Ignore a damaged record and keep the defaults.
  }
  const given = new URLSearchParams(location.search).get('set')
  if (given)
    for (const pair of given.split(/[;,]/)) {
      const at = pair.indexOf('=')
      if (at > 0) assign(pair.slice(0, at).trim(), pair.slice(at + 1).trim(), true)
    }
}
for (const [key, item] of items) if (item.reload) built[key] = read(key)

export const settings = {
  groups,
  presets,
  item: (key) => items.get(key),
  get: read,
  // set('camera.fov', 60) or set({ 'camera.fov': 60, 'light.sun': 1.1 })
  set(key, value) {
    if (key && typeof key === 'object') {
      const results = Object.entries(key).map(([k, v]) => assign(k, v))
      save()
      return {
        ok: results.every((r) => r.ok),
        reload: settings.pending().length > 0,
        errors: results.filter((r) => !r.ok).map((r) => r.error),
      }
    }
    const result = assign(key, value)
    save()
    return result
  },
  // reset() for everything, reset('camera') for one page, reset('camera.fov') for one value.
  reset(which) {
    for (const [key, item] of items)
      if (!which || key === which || key.startsWith(which + '.')) assign(key, item.value)
    save()
    return { ok: true, reload: settings.pending().length > 0 }
  },
  preset(name) {
    const chosen = presets[name]
    if (!chosen) return { ok: false, error: 'No preset called ' + name }
    // A preset is about the game's look. It leaves the menus as they are.
    for (const [key, item] of items)
      if (!key.startsWith('interface.')) assign(key, key in chosen.values ? chosen.values[key] : item.value)
    save()
    return { ok: true, reload: settings.pending().length > 0 }
  },
  // Settings whose change needs the figures rebuilt.
  pending: () => Object.keys(built).filter((key) => read(key) !== built[key]),
  changed: () => [...items.keys()].filter((key) => read(key) !== items.get(key).value),
  values() {
    const all = {}
    for (const key of items.keys()) all[key] = read(key)
    return all
  },
  // A full description for a script or an agent: every setting with its
  // label, kind, limits, choices, default and present value.
  describe: () =>
    groups.map((g) => ({
      id: g.id,
      title: g.title,
      note: g.note,
      settings: g.items.map(({ key, label, type, min, max, step, unit, options, help, value, reload }) => ({
        key,
        label,
        type,
        ...(type === 'range' ? { min, max, step, unit: unit?.trim() } : {}),
        ...(type === 'select' ? { options: options.map(([v, text]) => ({ value: v, label: text })) } : {}),
        help: help || undefined,
        default: value,
        value: read(key),
        needsReload: !!reload,
      })),
    })),
  export: () => JSON.stringify(Object.fromEntries(settings.changed().map((key) => [key, read(key)]))),
  import(text) {
    let record
    try {
      record = typeof text === 'string' ? JSON.parse(text) : text
    } catch {
      return { ok: false, errors: ['That is not a settings record.'] }
    }
    if (!record || typeof record !== 'object') return { ok: false, errors: ['That is not a settings record.'] }
    for (const [key, item] of items) if (!(key in record)) assign(key, item.value)
    return settings.set(record)
  },
  on(fn) {
    listeners.add(fn)
    return () => listeners.delete(fn)
  },
}
