// What two players do on the stage of the Rose: who comes in at which door,
// where they stand, when they walk, what they do with their hands and what they
// hold. A line keeps its staging as a few plain words, for example
//
//   enter left, front, slow, read letter / sit
//
// Before the stroke is whoever speaks the line, and after it is the other one.
// `direct` turns the lines of a scene into places, paths and times that the
// stage can play, and into the directions that the script prints. Because both
// come from the same words, what is printed is what is done.
//
// Left and right are the player's own as they face the yard, so stage left is
// on the right of the picture. The two side doors, the hangings between them,
// the gallery above and the two posts are where the model of the Rose has them
// (rose/plan.js, rose/boards.js). North is -z, and the yard lies towards +z.

import { costumeFor, women } from './costumes.js'

const { hypot, min, max, abs, atan2, sin, cos, PI } = Math
const clamp = (v, a, b) => max(a, min(b, v))

// --- The words ------------------------------------------------------------

export const doors = {
  left: { name: 'at one door', at: [3.41, -4.91], out: [3.95, -6.2], in: [3.02, -3.98] },
  right: { name: 'at the other door', at: [-3.785, -4.905], out: [-4.32, -6.2], in: [-3.38, -3.96] },
  curtain: { name: 'from behind the hangings', at: [-0.33, -5.56], out: [-0.36, -6.75], in: [-0.29, -4.55] },
  above: { name: 'above, at a window', at: [-0.33, -5.95], out: [-0.33, -6.9], in: [-0.33, -5.95] },
}
export const posts = [
  { x: 3.47, z: -0.45, r: 0.62 },
  { x: -2.76, z: -0.76, r: 0.62 },
]

// Where to go, what the script calls it, and what the menu calls it.
export const marks = {
  front: { at: [0.1, -0.88], print: 'comes forward', menu: 'to the front' },
  'front left': { at: [1.6, -0.95], print: 'comes forward', menu: 'to the front, stage left' },
  'front right': { at: [-1.3, -0.95], print: 'comes forward', menu: 'to the front, stage right' },
  centre: { at: [0.1, -2.3], print: '', menu: 'to the middle' },
  left: { at: [2.25, -2.35], print: 'walks over the stage', menu: 'to stage left' },
  right: { at: [-2.05, -2.35], print: 'walks over the stage', menu: 'to stage right' },
  back: { at: [-0.25, -4.1], print: 'goes back', menu: 'to the back' },
  'left post': { at: [2.72, -0.98], print: 'stands by the post', menu: 'to the left post' },
  'right post': { at: [-1.98, -1.22], print: 'stands by the other post', menu: 'to the right post' },
  'left door': { at: [2.98, -4.02], print: 'goes to the door', menu: 'to the left door' },
  'right door': { at: [-3.32, -4.02], print: 'goes to the door', menu: 'to the right door' },
  sill: { print: 'stands at the door', menu: 'to stand at the door' },
  near: { print: 'draws near', menu: 'up to the other' },
  off: { print: 'walks aside', menu: 'away from the other' },
  round: { print: 'walks about the other', menu: 'round the other' },
  pace: { print: 'walks up and down', menu: 'up and down' },
  stool: { print: '', menu: 'to the stool' },
  chair: { print: '', menu: 'to the chair' },
  bench: { print: '', menu: 'to the bench' },
  table: { print: '', menu: 'to the table' },
  bed: { print: 'goes to the bed', menu: 'to the bed' },
  stall: { print: 'goes to the stall', menu: 'to the stall' },
}

// `print` is what the script says, with {t} for the thing. A small gesture that
// only goes with speaking is not printed. `s` is how long it takes. `near` is
// done within reach of the other one, and `alone` can be a line without words.
export const acts = {
  bow: { print: 'makes a leg', s: 2.1, alone: 1 },
  knock: { print: 'knocks', s: 1.6, alone: 1 },
  listen: { print: 'listens', s: 2.2, alone: 1 },
  peep: { print: 'peeps', s: 2.4, alone: 1 },
  point: { print: 'points', s: 1.8 },
  beckon: { print: 'beckons', s: 1.7 },
  shrug: { print: 'shrugs', s: 1.6, alone: 1 },
  double: { print: 'looks, and looks again', s: 2.1, alone: 1 },
  start: { print: 'starts back', s: 1.5, alone: 1 },
  angry: { print: 'shakes a fist', s: 1.8, alone: 1 },
  stamp: { print: 'stamps', s: 1.4, alone: 1 },
  stumble: { print: 'stumbles', s: 1.8, alone: 1 },
  laugh: { print: 'laughs', s: 2.1, alone: 1 },
  weep: { print: 'weeps', s: 2.8, alone: 1 },
  pray: { print: 'lifts both hands to heaven', s: 2.6, alone: 1 },
  hush: { print: 'lays a finger on the lips', s: 1.8, alone: 1 },
  whisper: { print: 'whispers', s: 2.4, near: 1, alone: 1 },
  hand: { print: 'takes the other by the hand', s: 2.4, near: 1, alone: 1 },
  embrace: { print: 'embraces', s: 2.6, near: 1, alone: 1 },
  strike: { print: 'strikes', s: 1.4, near: 1, alone: 1 },
  cover: { print: 'hides the face', s: 2.4, alone: 1 },
  wring: { print: 'wrings the hands', s: 2.6, alone: 1 },
  shiver: { print: 'shivers', s: 2.2, alone: 1 },
  tongue: { print: 'puts out a tongue', s: 2.6, alone: 1 },
  search: { print: 'looks about', s: 2.6, alone: 1 },
  turn: { print: 'turns away', s: 1.3, alone: 1 },
  silent: { print: 'stands still', s: 1.9, alone: 1 },
  read: { print: 'reads {t}', s: 2.8, thing: 'letter', alone: 1 },
  show: { print: 'holds up {t}', s: 1.9, thing: 'purse', alone: 1 },
  give: { print: 'gives {t}', s: 1.9, thing: 'purse', near: 1, alone: 1 },
  take: { print: 'takes {t}', s: 1.9, thing: 'purse', near: 1, alone: 1 },
  hide: { print: 'hides {t}', s: 1.6, thing: 'letter', alone: 1 },
  down: { print: 'lays down {t}', s: 1.7, thing: 'purse', alone: 1 },
  drink: { print: 'drinks', s: 2.6, thing: 'cup', alone: 1 },
  count: { print: 'counts the money', s: 2.6, thing: 'purse', alone: 1 },
  draw: { print: 'draws {t}', s: 1.6, thing: 'dagger', alone: 1 },
  wear: { print: 'puts on {t}', s: 2.4, thing: 'crown', alone: 1 },
  doff: { print: 'takes off {t}', s: 2, thing: 'crown', alone: 1 },
  // These go with speech and are not printed.
  open: { s: 1.7 },
  heart: { s: 1.9 },
  no: { s: 1.5 },
  yes: { s: 1.2 },
  tell: { s: 2 },
  plead: { s: 2.2 },
  think: { s: 2.2 },
  sing: { s: 3 },
  dance: { print: 'dances', s: 3 },
}

// How somebody holds themself, which leaves the hands free for something else.
export const poses = { kneel: 'kneels', rise: 'rises', sit: 'sits' }

export const thingNames = {
  letter: 'a letter', will: 'a will', book: 'a book', purse: 'a purse', coin: 'a coin', cup: 'a cup', candle: 'a candle',
  lantern: 'a lantern', dagger: 'a dagger', crown: 'a crown', coat: 'a coat', hat: 'a hat', key: 'a key', spoon: 'a spoon',
  flower: 'a flower', bread: 'a loaf', napkin: 'a napkin', flask: 'a flask', staff: 'a staff', ring: 'a ring',
  // Whatever has no likeness of its own among the properties.
  bundle: 'something in a cloth',
}
export const furnitureNames = {
  stool: 'a stool', chair: 'a chair of state', table: 'a table', bed: 'a curtained bed', bench: 'a bench', stall: 'a stall', chest: 'a chest',
}
const seats = ['stool', 'chair', 'bench', 'chest', 'bed']
const slots = {
  left: [1.95, -2.6, -0.42],
  right: [-1.75, -2.6, 0.42],
  centre: [0.1, -2.7, 0],
  back: [-0.27, -4.35, 0],
  'front left': [1.55, -1.75, -0.5],
  'front right': [-1.3, -1.75, 0.5],
  'beside left': [1.12, -2.55, -0.7],
  'beside right': [-0.92, -2.55, 0.7],
}
const paces = { slow: 0.68, quick: 1.95 }
const walking = 1.12

const list = (o) => Object.keys(o).sort((a, b) => b.length - a.length)
const wayNames = list(doors), markNames = list(marks), slotNames = list(slots)

// One side of the stroke. Words it doesn't know are left out, so that a scene
// saved by a later version of the game still plays.
function readPart(text) {
  const part = {}
  for (const word of text.split(',').map((w) => w.trim().toLowerCase()).filter(Boolean)) {
    const [first, ...rest] = word.split(' '), after = rest.join(' ')
    if (['enter', 'exit'].includes(first) && wayNames.includes(after)) part[first] = after
    else if (['within', 'exeunt', 'knocking', 'stay'].includes(word)) part[word] = true
    else if (first === 'hold' && thingNames[after]) part.hold = after
    else if (Object.hasOwn(marks, word)) part.to = word
    else if (Object.hasOwn(paces, word)) part.pace = word
    else if (poses[word]) part.pose = word
    else if (Object.hasOwn(acts, first) && (!after || thingNames[after])) {
      part.act = first
      if (after) part.thing = after
    }
  }
  return part
}
export function readStage(text) {
  const [me = '', they = ''] = String(text || '').split('/')
  return { me: readPart(me), they: readPart(they) }
}
const writePart = (p) =>
  [
    p.enter && 'enter ' + p.enter, p.within && 'within', p.knocking && 'knocking', p.hold && 'hold ' + p.hold, p.to, p.pace, p.pose,
    p.act && p.act + (p.thing ? ' ' + p.thing : ''), p.exit && 'exit ' + p.exit, p.exeunt && 'exeunt', p.stay && 'stay',
  ].filter(Boolean).join(', ')
export const writeStage = ({ me = {}, they = {} }) => {
  const a = writePart(me), b = writePart(they)
  return a + (b ? ' / ' + b : '')
}
// The same staging seen in a glass.
export const flipStage = (text) => String(text || '').replace(/\b(left|right)\b/g, (side) => (side === 'left' ? 'right' : 'left'))

// What stands on the stage and what each has about them when they come in:
//   stool right, table centre; a lantern; b spoon
export function readSet(text) {
  const [things = '', ...have] = String(text || '').split(';')
  const furniture = []
  for (const word of things.split(',').map((w) => w.trim())) {
    const kind = word.split(' ')[0], slot = slotNames.find((s) => word === kind + ' ' + s)
    if (furnitureNames[kind] && slot) furniture.push({ kind, slot, x: slots[slot][0], z: slots[slot][1], yaw: slots[slot][2] })
  }
  const holds = [null, null], wears = [null, null]
  for (const word of have) {
    const [who, thing, on] = word.trim().split(' ')
    if (['a', 'b'].includes(who) && thingNames[thing]) (on === 'on' ? wears : holds)[who === 'b' ? 1 : 0] = thing
  }
  return { furniture, holds, wears }
}

// --- Chance ---------------------------------------------------------------

// The same scene is staged the same way each time, and two scenes differently.
export function dice(text) {
  let n = 2166136261
  for (const ch of String(text)) n = Math.imul(n ^ ch.charCodeAt(0), 16777619) >>> 0
  return () => {
    n = (n + 0x6d2b79f5) >>> 0
    let t = Math.imul(n ^ (n >>> 15), n | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const one = (roll, items) => items[Math.floor(roll() * items.length)]

// --- Suiting the action to the word ---------------------------------------

// What a player does with a hand while saying something, by the words in it.
// The first that fits is used.
const cues = [
  [/\b(hark|hear you|what noise|who’s there|who goes)\b/i, 'listen'],
  [/\b(hush|softly|speak low|not so loud|peace)\b/i, 'hush'],
  [/\b(come hither|come near|this way|walk with me|come, sir|follow me)\b/i, 'beckon'],
  [/\b(farewell|good night|God give you|I thank you|your servant)\b/i, 'bow'],
  [/\b(I know not|I care not|cannot tell|who knows|not I)\b/i, 'shrug'],
  [/\b(heaven|God|pray|soul|angels?)\b/i, 'pray'],
  [/\b(heart|love|swear|troth|honest|upon my)\b/i, 'heart'],
  [/\b(pity|spare|beseech|I beg|for God’s sake)\b/i, 'plead'],
  [/\b(yonder|there|that one|look|see|this)\b/i, 'point'],
  [/\b(one|two|three|four|five|first|second|besides|neither|and then)\b/i, 'tell'],
  [/^(no|nay|never|not|nothing|nobody)\b/i, 'no'],
  [/^(ay|yes|true|well said|so)\b/i, 'yes'],
  [/\b(think|remember|once|wonder|perhaps|it may be)\b/i, 'think'],
  [/!/, 'stamp'],
  [/\?/, 'open'],
]
const suit = (text) => cues.find(([pattern]) => pattern.test(text))?.[1]
const words = (line) => line.text.trim().split(/\s+/).filter(Boolean).length
const spokenHow = (line) => ['speak', 'aside', 'song'].includes(line.gesture)
export const sayFor = (line) => min(16, 1.05 + words(line) * 0.3)

// --- Places and paths -----------------------------------------------------

// Keeps a mark on the boards, clear of the edge, the posts and the furniture,
// and not behind a post, where half the yard would lose sight of it.
function onBoards(x, z, set, gap = 0.34) {
  z = clamp(z, -4.35, -0.82)
  const wide = 2.5 + 0.36 * (-z - 0.8)
  x = clamp(x, -wide, wide)
  for (const o of [...posts, ...set.furniture.map((f) => ({ x: f.x, z: f.z, r: reach(f) }))]) {
    const d = hypot(x - o.x, z - o.z), clear = o.r + gap * 0.5
    if (d >= clear) continue
    const k = d < 0.01 ? [0, 1] : [(x - o.x) / d, (z - o.z) / d]
    x = o.x + k[0] * clear
    z = o.z + k[1] * clear
  }
  return [x, z]
}
const reach = (f) => ({ stool: 0.36, bench: 0.62, chair: 0.78, table: 0.82, bed: 1.12, stall: 0.92, chest: 0.62 })[f.kind]

// A walk round whatever stands in the way: at most two corners are needed on so
// small a stage. `skip` is the seat they are walking to.
export function wayRound(from, to, blocks, depth = 0) {
  const [ax, az] = from, [bx, bz] = to
  const dx = bx - ax, dz = bz - az, len = hypot(dx, dz)
  if (len < 0.05 || depth > 2) return [from, to]
  let worst = null
  for (const o of blocks) {
    const t = clamp(((o.x - ax) * dx + (o.z - az) * dz) / (len * len), 0, 1)
    if (t <= 0.02 || t >= 0.98) continue
    const px = ax + dx * t - o.x, pz = az + dz * t - o.z, d = hypot(px, pz)
    if (d < o.r && (!worst || t < worst.t)) worst = { o, t, px, pz, d }
  }
  if (!worst) return [from, to]
  const { o, px, pz, d } = worst
  const nx = d > 0.02 ? px / d : -dz / len, nz = d > 0.02 ? pz / d : dx / len
  let corner = [o.x + nx * (o.r + 0.12), o.z + nz * (o.r + 0.12)]
  // Never by way of the yard.
  if (corner[1] > -0.62) corner = [o.x - nx * (o.r + 0.12), o.z - nz * (o.r + 0.12)]
  const rest = blocks.filter((b) => b !== o)
  return [...wayRound(from, corner, rest, depth + 1).slice(0, -1), ...wayRound(corner, to, rest, depth + 1)]
}
export const lengthOf = (path) => path.slice(1).reduce((sum, p, i) => sum + hypot(p[0] - path[i][0], p[1] - path[i][1]), 0)

// --- The director ---------------------------------------------------------

const name = (scene, n) => scene.roles?.[n]?.name?.trim() || (n ? 'Second player' : 'First player')

// Fills in a line that has no staging of its own, or only part of one. The
// habits are those of a player on an open stage: come forward to tell the yard
// something, go up to a person to press them, draw off to refuse, and stand
// still for a quick exchange.
function invent(line, plan, now, roll) {
  const { me, they } = plan, { my, your, i, count, set, quick, before } = now
  const other = (items) => {
    const left = items.filter((x) => !now.recent.includes(x))
    return one(roll, left.length ? left : items)
  }
  const n = words(line), far = my.on && your.on ? hypot(my.x - your.x, my.z - your.z) : 0
  const speech = spokenHow(line)
  if (line.gesture === 'entrance') Object.assign(me, { to: me.to || 'front', act: me.act || 'bow' })
  if (line.gesture === 'dance') Object.assign(me, { to: me.to || (my.pose === 'stand' ? 'front' : undefined), act: 'dance' })
  // Room for the dance, and nobody in front of it.
  if (line.gesture === 'dance' && your.on && !your.above && your.pose === 'stand' && !they.to && !they.exit) they.to = your.x > 0.1 ? 'left' : 'right'
  if (!speech && !me.act && !me.pose) me.act = Object.hasOwn(acts, line.gesture) ? line.gesture : 'silent'
  if (me.to || me.exit || me.enter || me.within || i === count - 1) return
  // Someone at a window stays there, and nobody can go up to them.
  if (my.above || your.above) {
    if (!speech) return
    me.act ||= suit(line.text)
    if (!my.above && my.pose === 'stand' && before !== i - 1 && roll() < 0.6) me.to = other(n > 14 ? ['pace', 'front'] : ['left', 'right', 'front', 'centre'])
    return
  }
  const settled = my.pose !== 'stand'
  if (line.gesture === 'aside') {
    if (!settled) me.to = my.x > your.x ? 'front left' : 'front right'
    if (!they.act && !they.pose && !they.to && your.pose === 'stand') they.act = one(roll, ['turn', 'search', 'think'])
    return
  }
  if (line.gesture === 'song') {
    if (!settled) me.to = 'front'
    me.act = 'sing'
    return
  }
  if (!speech) {
    if (acts[me.act]?.near && far > 1.1) me.to = 'near'
    return
  }
  if (settled) {
    // Someone sitting stays so for most of a talk, and gets up to a long speech.
    if (n > 17 && !me.act && roll() < 0.6) Object.assign(me, { pose: 'rise', to: one(roll, ['front', 'pace']) })
  } else if (n >= 24) Object.assign(me, { to: roll() < 0.55 ? 'pace' : 'front', pace: 'slow' })
  else if (n >= 15) me.to = other(['front', 'round', my.x > your.x ? 'front left' : 'front right'])
  else if (quick && far < 1.6) me.to = undefined
  else if (/^(no|nay|never|not|nothing|I will not|I cannot)\b/i.test(line.text)) me.to = roll() < 0.7 ? 'off' : undefined
  else if (/\?$/.test(line.text) && far > 1.35) me.to = 'near'
  else if (before !== i - 1 && roll() < 0.62)
    me.to = other(far > 2.2 ? ['near', 'centre'] : ['off', 'round', my.x > your.x ? 'left' : 'right', my.x > your.x ? 'left post' : 'right post'])
  if (!me.act && !me.pose) me.act = suit(line.text)
  // The other has a life of their own.
  if (!they.act && !they.pose && !they.to && your.on && your.pose === 'stand' && n > 9 && roll() < 0.34) {
    const seat = set.furniture.find((f) => seats.includes(f.kind) && f.kind !== 'bed' && f.kind !== 'chair' && !now.taken(f))
    if (seat && roll() < 0.5) Object.assign(they, { to: seat.kind, pose: 'sit' })
    else they.act = one(roll, ['think', 'turn', 'yes', 'no', 'open'])
  }
}

// How an exit is made if nobody has said: together by one door, or severally.
function leave(plans, lines, roll) {
  const n = lines.length - 1
  if (n < 0) return
  const gone = new Set()
  plans.forEach((p, i) => {
    const s = lines[i].speaker
    for (const [who, part] of [[s, p.me], [1 - s, p.they]]) {
      if (part.enter) gone.delete(who)
      if (part.exit) gone.add(who)
      if (part.exeunt) gone.add(0).add(1)
    }
  })
  const last = plans[n], s = lines[n].speaker
  if (gone.size === 2) return
  if (last.me.stay) gone.add(s)
  if (last.they.stay) gone.add(1 - s)
  const door = one(roll, ['left', 'right'])
  if (!gone.has(s)) last.me.exit = door
  if (!gone.has(1 - s)) last.they.exit = roll() < 0.5 ? door : door === 'left' ? 'right' : 'left'
}

// Works through the scene from the top. Each beat says how things stand when
// the line begins, what is done and when, how long it lasts, where the eye
// should be, and what the script prints before, beside and after the words. `music`
// gives the length and beat of a line that is sung or danced.
export function direct(scene, music = () => null) {
  const parts = [0, 1].map((n) => name(scene, n))
  const roll = dice(scene.id || scene.title)
  const set = readSet(scene.set)
  const lines = scene.lines
  const plans = lines.map((l) => readStage(l.stage))
  const flat = (f, x, z) => [f.x + x * cos(f.yaw) + z * sin(f.yaw), f.z - x * sin(f.yaw) + z * cos(f.yaw)]
  const fresh = (n) => ({ on: false, way: null, x: 0, z: 0, yaw: 0, pose: 'stand', seat: null, holds: set.holds[n] ? [set.holds[n]] : [], worn: set.wears[n], hid: [], watch: 'other' })
  const cast = [fresh(0), fresh(1)]
  const taken = (f) => cast.some((p) => p.seat === f)
  // What has been put down, and where: on a board if there is one in reach.
  let laid = []
  const surface = { table: 0.77, stall: 0.8 }
  const putDown = (p, other) => {
    const f = set.furniture.find((x) => surface[x.kind] && hypot(x.x - p.x, x.z - p.z) < 1.8)
    if (!f) return [p.x + (other.on && other.x < p.x ? -0.34 : 0.34), 0, p.z + 0.24]
    const n = laid.filter((l) => l.on === f).length
    const [x, z] = flat(f, clamp((p.x > f.x ? 0.36 : -0.36) + n * (p.x > f.x ? -0.24 : 0.24), -0.45, 0.45), 0.06)
    return [x, surface[f.kind], z, f]
  }
  leave(plans, lines, roll)

  // Nobody can speak who has not come in. If the scene doesn't say how, the
  // one spoken to is found on the stage, and the other comes in to them.
  const comes = [0, 1].map((n) => lines.findIndex((l, i) => {
    const part = l.speaker === n ? plans[i].me : plans[i].they
    return part.enter || part.within
  }))
  const speaks = [0, 1].map((n) => lines.findIndex((l) => l.speaker === n))
  const sides = roll() < 0.5 ? ['left', 'right'] : ['right', 'left']
  for (const n of [0, 1]) {
    if (comes[n] >= 0 && (speaks[n] < 0 || comes[n] <= speaks[n])) continue
    if (speaks[n] < 0 && !plans.some((p, i) => lines[i].speaker !== n && Object.keys(p.they).some((k) => k !== 'stay'))) continue
    const at = 0, part = lines[at]?.speaker === n ? plans[at]?.me : plans[at]?.they
    if (!part) continue
    part.enter = sides[n]
    if (!part.to) part.to = part.enter === 'left' ? 'left' : 'right'
  }

  const beats = [], met = [false, false]
  let quickRun = 0, lastMove = -9
  // The last few walks, so that the next is a different one.
  const recent = []
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i], s = line.speaker, o = 1 - s
    const plan = plans[i], my = cast[s], your = cast[o]
    const talk = spokenHow(line)
    quickRun = talk && words(line) <= 8 ? quickRun + 1 : 0
    // Someone who went out has to come in again before saying anything more.
    if (!my.on && !plan.me.enter && !plan.me.within) plan.me.enter = my.way || sides[s]
    invent(line, plan, { recent, my, your, i, count: lines.length, set, quick: quickRun > 1, before: lastMove, taken }, roll)
    if (plan.me.to) recent.push(plan.me.to)
    if (recent.length > 3) recent.shift()
    if (plan.me.exeunt) {
      const door = plan.me.exit || sides[0]
      plan.me.exit = door
      plan.they.exit ||= door
    }
    const start = cast.map((p) => ({ ...p, holds: [...p.holds], hid: [...p.hid] }))
    start.laid = laid.map(({ thing, at }) => ({ thing, at }))
    const cuesOf = [], prints = { before: [], how: '', other: '', after: [] }
    const add = (t, who, does, more = {}) => cuesOf.push({ t, who, does, ...more })
    const tune = music(line)
    const say = talk ? tune?.duration || sayFor(line) : 0
    let lead = 0.12, busy = 0, clash = null

    // Coming in. Both may come in together, the second a pace behind.
    const entering = [[o, plan.they], [s, plan.me]].filter(([n, p]) => p.enter && !cast[n].on)
    entering.sort((a, b) => (a[1].enter === b[1].enter ? (a[0] === s ? -1 : 1) : 0))
    entering.forEach(([n, part], k) => {
      const door = doors[part.enter], p = cast[n]
      Object.assign(p, { on: true, way: part.enter, x: door.out[0], z: door.out[1], pose: 'stand', seat: null })
      p.above = part.enter === 'above'
      if (part.hold && !p.holds.includes(part.hold)) p.holds.push(part.hold)
      const t = k * 0.55
      add(t, n, 'enter', { way: part.enter })
      if (p.above) [p.x, p.z] = door.in
      // Straight on from the door before turning anywhere.
      p.from = p.above ? null : door.in
      p.wait = t + 0.28
      if (n === s) lead = max(lead, p.above ? 1.1 : t + 1.25)
    })
    if (plan.me.knocking) add(0.1, s, 'noise', { sound: 'knocking' })
    if (plan.me.within) add(0, s, 'within', { way: my.way || plan.me.enter || sides[s] })

    const walk = (n, part, t) => {
      const p = cast[n], other = cast[1 - n]
      if (p.above || !p.on || part.within) return 0
      let to = part.to
      const act = acts[part.act]
      if (part.pose === 'sit' && !marks[to]) to = set.furniture.find((f) => seats.includes(f.kind) && !taken(f))?.kind || to
      if (act?.near && other.on && !other.above && !['near', 'round'].includes(to)) to = part.to = 'near'
      if (['near', 'round', 'off'].includes(to) && (!other.on || other.above)) to = part.to = p.from ? undefined : 'centre'
      if (p.from && !to) to = p.way === 'left' ? 'left' : p.way === 'right' ? 'right' : 'centre'
      if (!to) return 0
      const speed = paces[part.pace] || walking
      const blocks = [...posts, ...set.furniture.map((f) => ({ x: f.x, z: f.z, r: reach(f), f }))]
      const here = [p.x, p.z]
      let goal, face = null, seat = null, kind = 'other'
      if (to === 'sill') {
        // In the doorway, with one leaf held open.
        const door = doors[p.way] || doors.left
        goal = [door.at[0] * 1.012, door.at[1] - 0.16]
        p.from = null
      } else if (furnitureNames[to]) {
        const f = set.furniture.find((x) => x.kind === to && !taken(x)) || set.furniture.find((x) => x.kind === to)
        if (!f) return 0
        if (part.pose === 'sit' && seats.includes(f.kind) && !taken(f)) {
          seat = f
          goal = f.kind === 'bed' ? flat(f, 0.2, 0.86) : flat(f, 0, f.kind === 'chair' ? 0.98 : 0.5)
          face = f.yaw
        } else if (f.kind === 'stall') {
          // The seller behind the board and the buyer before it.
          const kept = hypot(other.x - flat(f, 0, -0.72)[0], other.z - flat(f, 0, -0.72)[1]) < 0.5
          goal = kept ? flat(f, f.x > 0 ? -1.12 : 1.12, 0.42) : flat(f, 0, -0.72)
        } else goal = flat(f, here[0] > f.x ? reach(f) + 0.12 : -reach(f) - 0.12, 0.24)
      } else if (to === 'near' || to === 'round') {
        if (!other.on || other.above) goal = marks.centre.at
        else {
          let dx = p.x - other.x, dz = p.z - other.z
          if (to === 'round') dx = -dx || 1
          // Side by side as the yard sees them, or one hides the other.
          const side = dx < 0 ? -1 : 1, gap = act?.near ? 0.74 : 1.02
          const slope = clamp(dz / max(0.3, abs(dx)), -0.42, 0.42)
          const k = gap / hypot(1, slope)
          goal = onBoards(other.x + side * k, other.z + slope * k, { furniture: set.furniture.filter((f) => f !== other.seat) }, 0.2)
        }
      } else if (to === 'off') {
        const side = other.on && p.x < other.x ? -1 : 1
        goal = onBoards(p.x + side * (1.35 + 0.5 * roll()), p.z + (roll() - 0.5) * 1.3, set)
        if (other.on && hypot(goal[0] - other.x, goal[1] - other.z) < 1.5) goal = onBoards(p.x - side * 2.6, p.z + 0.8, set)
      } else if (to === 'pace') goal = null
      else goal = onBoards(...marks[to].at, set)

      let path
      if (to === 'pace') {
        // To and fro across the front, for as long as the speech lasts.
        const z = clamp(p.from ? -1.5 : p.z + 0.35, -2.1, -0.95), side = p.x > 0 ? -1 : 1
        const turnAt = (k) => onBoards(0.1 + side * (k % 2 ? -1 : 1) * (1.25 - 0.12 * k), z + (k % 2 ? 0.16 : 0), set)
        path = [here]
        if (p.from) path.push(p.from)
        for (let k = 0; k < 5 && lengthOf(path) < (say - 0.6) * speed; k++) path.push(turnAt(k))
        if (path.length < 2) path.push(turnAt(0))
        goal = path.at(-1)
        kind = 'yard'
      } else {
        // Not straight in front of the other one, where the yard would lose them.
        if (other.on && !other.above && !seat && to !== 'near' && abs(goal[0] - other.x) < 0.85 && goal[1] > other.z + 0.5) {
          const side = goal[0] === other.x ? (p.x < other.x ? -1 : 1) : Math.sign(goal[0] - other.x)
          goal = onBoards(other.x + side * 1.05, goal[1], set)
        }
        if (other.on && !other.above && to !== 'near' && hypot(goal[0] - other.x, goal[1] - other.z) < 0.95) {
          const side = goal[0] >= other.x ? 1 : -1
          goal = onBoards(other.x + side * 1.05, goal[1], set)
          if (hypot(goal[0] - other.x, goal[1] - other.z) < 0.8) goal = onBoards(other.x - side * 1.1, goal[1], set)
        }
        const clear = blocks.filter((b) => b.f !== seat && b.f !== p.seat)
        if (other.on && !other.above) clear.push({ x: other.x, z: other.z, r: 0.62 })
        const begin = p.from || here
        path = wayRound(begin, goal, clear)
        if (p.from) path = [here, ...path]
      }
      const long = lengthOf(path)
      if (long < 0.12 && !seat) return 0
      part.moved = long > 0.45
      const wait = p.from ? p.wait : t
      // Someone still sitting gets up first.
      const up = p.pose !== 'stand' ? 0.8 : 0
      if (up) add(wait, n, 'pose', { pose: 'stand' })
      add(wait + up, n, 'walk', { path, speed, watch: kind === 'yard' ? 'yard' : undefined, face: kind === 'yaw' ? face : undefined })
      const arrives = wait + up + long / speed + 0.35
      Object.assign(p, { x: goal[0], z: goal[1], pose: 'stand', seat: null, from: null })
      if (face !== null) p.yaw = face
      p.faced = kind === 'yaw' ? face : null
      if (seat) {
        const [x, z] = seat.kind === 'bed' ? flat(seat, 0.2, 0.42) : flat(seat, 0, seat.kind === 'chair' ? 0.06 : 0)
        add(arrives, n, 'pose', { pose: 'sit', seat: [x, z, seat.yaw, seat.kind] })
        Object.assign(p, { pose: 'sit', seat, x, z })
        return arrives + 0.9
      }
      if (part === plan.me && to !== 'pace') lastMove = i
      return arrives
    }

    // What the hands do. A thing that nobody holds is taken out of a sleeve, a
    // purse or a pocket, as players did.
    const act = (n, part, t) => {
      const p = cast[n], other = cast[1 - n]
      let ready = 0
      if (part.pose === 'rise' && p.pose !== 'stand') {
        add(t, n, 'pose', { pose: 'stand' })
        Object.assign(p, { pose: 'stand', seat: null })
        ready = t + 0.7
      } else if (part.pose === 'kneel' && p.pose !== 'kneel') {
        add(t, n, 'pose', { pose: 'kneel' })
        p.pose = 'kneel'
        ready = t + 1.1
      }
      if (part.act === 'take') {
        const thing = part.thing || acts.take.thing, held = p.holds.includes(thing)
        if (held || (p.worn !== thing && !cast[1 - n].holds.includes(thing) && cast[1 - n].worn !== thing && !laid.some((l) => l.thing === thing))) part.act = 'show'
        else if (p.worn === thing) part.act = 'doff'
      }
      // It is hidden already.
      if (part.act === 'hide' && p.hid.includes(part.thing || acts.hide.thing) && !p.holds.includes(part.thing || acts.hide.thing)) part.act = part.thing = undefined
      if (!part.act) return ready
      t = max(t, ready && ready - 0.4)
      const a = acts[part.act]
      const thing = a.thing && (part.thing || (part.act === 'show' || part.act === 'give' || part.act === 'down' || part.act === 'hide' ? p.holds.at(-1) : null) || a.thing)
      // Nobody can use what the other one has.
      const has = (q, x) => q.holds.includes(x) || q.worn === x
      const wanted = part.thing || a.thing
      if (wanted && part.act !== 'take' && has(other, wanted) && !has(p, wanted) && (part.thing || !p.holds.length)) {
        clash ||= n === s ? 'me' : 'they'
        part.act = undefined
        return ready
      }
      const more = { act: part.act, s: ['sing', 'dance'].includes(part.act) ? tune?.duration || a.s : a.s, pulse: tune?.pulse }
      if (thing) {
        more.thing = thing
        if (part.act === 'take') {
          const down = laid.find((l) => l.thing === thing)
          more.from = other.holds.includes(thing) ? 1 - n : null
          if (down) more.at = down.at
          laid = laid.filter((l) => l !== down)
          other.holds = other.holds.filter((x) => x !== thing)
          p.holds = [...p.holds.filter((x) => x !== thing), thing]
        } else {
          if (!p.holds.includes(thing) && p.worn !== thing) {
            more.out = true
            // Picked up again from where it was laid.
            laid = laid.filter((l) => l.thing !== thing)
            p.holds.push(thing)
          }
          if (part.act === 'give' && p.worn === thing) p.worn = null
          if (part.act === 'give' && other.on && !other.above) {
            more.to = 1 - n
            p.holds = p.holds.filter((x) => x !== thing)
            other.holds = [...other.holds.filter((x) => x !== thing), thing]
          }
          p.hid = p.hid.filter((x) => x !== thing)
          if (part.act === 'hide') p.hid.push(thing)
          if (part.act === 'hide' || part.act === 'down') p.holds = p.holds.filter((x) => x !== thing)
          if (part.act === 'down') {
            const [x, y, z, on] = putDown(p, other)
            more.at = [x, y, z]
            laid.push({ thing, at: more.at, on })
          }
          if (part.act === 'doff') {
            p.worn = null
            p.holds = [...p.holds.filter((x) => x !== thing), thing]
          }
          if (part.act === 'wear') {
            p.holds = p.holds.filter((x) => x !== thing)
            p.worn = thing
          }
        }
        // Two hands.
        for (const q of cast) if (q.holds.length > 2) q.holds.shift()
      }
      add(t, n, 'act', more)
      return t + a.s
    }

    // A song starts with its tune.
    if (line.gesture === 'song') lead = 0.05
    // Nobody sits down, kneels or gets up who has done so already.
    for (const [n, part] of [[s, plan.me], [o, plan.they]]) {
      const { pose } = cast[n]
      if (part.pose === 'sit' && pose === 'sit') part.pose = part.to = undefined
      if (part.pose === (pose === 'stand' ? 'rise' : pose)) part.pose = undefined
    }
    // The other one first, since the speaker may be walking up to them.
    const theirsTo = plan.they.enter || !plan.they.to ? walk(o, plan.they, 0.2) : walk(o, plan.they, lead + min(0.9, say * 0.3))
    const step = walk(s, plan.me, talk ? max(0.05, lead - 0.25) : 0.05)
    const a = acts[plan.me.act]
    // Business before the words if it is what the words are about.
    const ahead = talk && ['knock', 'listen', 'read', 'draw', 'peep'].includes(plan.me.act)
    const when = plan.me.act === 'sing' ? 0 : talk
      ? a?.near ? max(step - 0.25, lead + 0.2) : ahead ? max(0.1, plan.me.act === 'knock' ? step : 0.2) : lead + min(1.4, 0.18 * say)
      : step
    if (ahead && plan.me.act === 'knock') lead = max(lead, when + 1.15)
    if (ahead && ['listen', 'peep', 'read'].includes(plan.me.act)) lead = max(lead, 0.7)
    const done = act(s, plan.me, when)
    const answers = plan.they.act || plan.they.pose ? act(o, plan.they, talk ? max(theirsTo, lead + say * (acts[plan.they.act]?.near ? 0.2 : 0.45)) : max(theirsTo, when + 0.4)) : 0
    if (talk) add(lead, s, 'say', { s: say, how: line.gesture })
    busy = max(tune?.duration || 0, lead + say + (talk ? 0.32 : 0.1), done - (talk ? 0.5 : 0), answers - 0.8, step - (talk ? 1.3 : 0.2), theirsTo - 1.4)

    // Going out, still talking if there is much to say.
    const outs = [[s, plan.me], [o, plan.they]].filter(([n, p]) => p.exit && cast[n].on)
    outs.forEach(([n, part], k) => {
      const p = cast[n], way = p.above ? 'above' : part.exit === 'above' ? sides[n] : part.exit, door = doors[way]
      const t = max(lead + say - (say > 5 ? 1.6 : 0.15), step, done - 0.4) + k * 0.55
      if (p.above) add(t, n, 'exit', { way, path: [[p.x, p.z], door.out], speed: walking })
      else {
        const up = p.pose !== 'stand' ? 0.8 : 0
        if (up) add(t, n, 'pose', { pose: 'stand' })
        const clear = [...posts, ...set.furniture.filter((f) => f !== p.seat).map((f) => ({ x: f.x, z: f.z, r: reach(f) }))]
        if (cast[1 - n].on) clear.push({ x: cast[1 - n].x, z: cast[1 - n].z, r: 0.6 })
        const speed = paces[part.pace] || walking * 1.12
        const path = [...wayRound([p.x, p.z], door.in, clear), door.out]
        add(t + up, n, 'exit', { way, path, speed })
        const over = t + up + (lengthOf(path) - 1.1) / speed
        busy = max(busy, i === lines.length - 1 ? over + 1 : t + up + min(2.4, over * 0.5))
      }
      Object.assign(p, { on: false, above: false, way, pose: 'stand', seat: null, x: door.out[0], z: door.out[1] })
    })

    // Which way each is looking once they have stopped.
    my.watch = line.gesture === 'aside' || line.gesture === 'song' || !your.on || plan.me.to === 'pace' || (words(line) >= 24 && /front/.test(plan.me.to || '')) ? 'yard' : 'other'
    your.watch = 'other'
    if (plan.they.act === 'turn') your.watch = 'away'
    add(0, s, 'watch', { at: my.watch })
    add(0, o, 'watch', { at: your.watch })

    // --- What is printed
    entering.forEach(([n, part]) => {
      const p = start[n], held = [...p.holds, part.hold].filter(Boolean)
      const same = entering.length > 1 && entering[0][1].enter === part.enter && entering[0][0] !== n
      if (same) return
      const both = entering.length > 1 && entering.every(([, q]) => q.enter === part.enter)
      const who = both ? entering.map(([m]) => name(scene, m)).join(' and ') : name(scene, n)
      const alone = !both && !cast[1 - n].on && !start[1 - n].on && !plan.me.within && !plan.they.within
      // How they look, the first time: "Enter Messenger, booted".
      let as = both || met[n] ? '' : costumeFor(parts[n], { situation: scene.situation, side: n ? 'b' : 'a', female: women.includes(scene.cast?.[n]) })?.as
      if (as === 'crowned' && !set.wears[n] && [...set.holds, ...set.wears].includes('crown')) as = ''
      met[n] = true
      if (both) met[1 - n] = true
      prints.before.push(`Enter ${who}${alone ? ' alone' : ''}${as ? ', ' + as : ''}${entranceOf(part.enter, beats)}${!both && held.length ? ', with ' + thingNames[held[0]] : ''}.`)
    })
    const phrase = (part) => {
      if (part.within) return part.act === 'knock' ? 'knocks within' : 'within'
      const bits = []
      const mark = marks[part.to]
      if (part.pose === 'rise') bits.push(poses.rise)
      if (mark?.print && part.moved && !part.enter && !part.exit && !(acts[part.act]?.near && part.to === 'near')) bits.push((part.pace === 'quick' ? 'hastily ' : '') + mark.print)
      if (part.pose && part.pose !== 'rise') bits.push(poses[part.pose])
      const a = acts[part.act]
      if (a?.print) bits.push(a.print.replace('{t}', the(part.thing || a.thing, start, s)))
      return bits.length > 1 ? bits.slice(0, -1).join(', ') + ', and ' + bits.at(-1) : bits[0] || ''
    }
    if (plan.me.knocking) prints.before.push('Knocking within.')
    // A line that is itself a direction says for itself what is done.
    prints.how = [line.gesture === 'aside' && 'aside', (talk || !line.text.trim()) && phrase(plan.me)].filter(Boolean).join(', ')
    const theirs = plan.they.exit && !plan.they.act && !plan.they.pose ? '' : phrase(plan.they)
    if (theirs) prints.other = `${name(scene, o)} ${theirs}.`
    if (outs.length === 2) prints.after.push(outs[0][1].exit === outs[1][1].exit ? 'Exeunt.' : 'Exeunt severally.')
    else if (outs.length) prints.after.push(outs[0][0] === s ? 'Exit.' : `Exit ${name(scene, outs[0][0])}.`)

    beats.push({ start, speaker: s, text: line.text, cues: cuesOf.sort((a, b) => a.t - b.t), lead, say, lasts: busy, print: prints, clash })
  }
  return { set, beats, parts, situation: scene.situation }
}

// The first door used is "one door", and the next is "the other door".
function entranceOf(way, beats) {
  if (way === 'curtain' || way === 'above') return ', ' + doors[way].name
  const used = beats.firstDoor ||= way
  return ', ' + (used === way ? 'at one door' : 'at the other door')
}
// A letter when it is first seen, and the letter after that.
function the(thing, start) {
  const seen = start.some((p) => p.holds.includes(thing) || p.hid.includes(thing) || p.worn === thing) || start.laid.some((l) => l.thing === thing)
  return seen ? thingNames[thing].replace(/^an? /, 'the ') : thingNames[thing]
}
