import { tier } from './inspirations.js'
import { blankPlay, blankScene } from './ledger.js'
import { verses } from './muse.js'
import { partOf } from './parts.js'
import { ideaSubjects, subjectNames, usedIdeaIds } from './score.js'
import { situations } from './situations.js'
import { dice, flipStage, thingNames } from './staging.js'

// From one to three ideas to a scene that can be played. No model is needed:
// a situation gives the beginning and the end, and each idea gives what
// happens between.

export { situations }

// --- Choosing -------------------------------------------------------------

const worth = { special: 15, rare: 8, ordinary: 2 }

// The three that would score highest together. What each is worth and what it
// is about are worked out once, since every three of them are compared. Only
// the best few are, so that a full Notebook is still quick to choose from.
export function pickIdeas(book, plays = [], first = []) {
  const used = usedIdeaIds(plays)
  const names = Object.keys(subjectNames)
  const measure = (e, i) => ({
    e,
    i,
    value: worth[tier(e)] * (used.has(e.id) ? 0.5 : 1),
    about: ideaSubjects(e).reduce((bits, k) => bits | (1 << names.indexOf(k)), 0),
    person: partOf(e).part ? 1 : 0,
  })
  const given = first.slice(0, 3).map(measure)
  const pool = (book || [])
    .filter((e) => e?.text?.trim() && !first.includes(e))
    .map(measure)
    .sort((a, b) => b.value - a.value || b.i - a.i)
    .slice(0, 36)
  const all = [...given, ...pool]
  if (all.length <= 3 || given.length === 3) return all.slice(0, 3).map((x) => x.e)
  // Worth what `synergy` says, with something for a mixture: two people and one
  // thing for them to talk about make a better scene than three remarks.
  const score = (x, y, z) => {
    const xy = x.about & y.about, yz = y.about & z.about, xz = x.about & z.about
    const links = !!xy + !!yz + !!xz
    const people = x.person + y.person + z.person
    return x.value + y.value + z.value + (xy & z.about ? 15 : links > 1 ? 12 : links ? 8 : 0) + [0, 3, 4, 1][people]
  }
  let best = [], top = -1
  const n = given.length
  for (let i = 0; i < (n ? 1 : all.length); i++)
    for (let j = n > 1 ? 1 : i + 1; j < (n > 1 ? 2 : all.length); j++)
      for (let k = j + 1; k < all.length; k++) {
        const s = score(all[i], all[j], all[k])
        if (s > top) (top = s), (best = [all[i], all[j], all[k]])
      }
  return best.map((x) => x.e)
}

// --- Parts ----------------------------------------------------------------

const suits = (sit, side, part) => {
  const words = part.toLowerCase().split(/[ ]+/)
  return words.some((w) => sit.suits[side].split(' ').includes(w))
}
const only = (sit, side) => (sit.only || '').includes(side)

// Puts up to two people from the ideas into the two parts. Anyone who belongs
// on one side takes it, and the rest take what is left.
function castParts(parts, sit) {
  const wanted = parts.filter((p) => p.part).slice(0, 3)
  const got = { a: null, b: null }
  const place = (p, side) => {
    if (got[side] || (only(sit, side) && !suits(sit, side, p.part))) return false
    got[side] = p
    return true
  }
  const waiting = []
  for (const p of wanted) {
    const fits = ['a', 'b'].filter((side) => suits(sit, side, p.part))
    if (!fits.some((side) => place(p, side))) waiting.push(p)
  }
  for (const p of waiting) place(p, 'a') || place(p, 'b')
  return got
}
const address = {
  king: 'your Grace', duke: 'your Grace', prince: 'my lord', queen: 'your Grace', tyrant: 'my lord', bishop: 'my lord', lord: 'my lord', 'old lord': 'my lord', judge: 'my lord', abbot: 'my lord', magistrate: 'my lord',
  lady: 'my lady', bride: 'madam', widow: 'mistress', wife: 'wife', husband: 'husband', landlady: 'mistress', housewife: 'mistress', aunt: 'madam', 'mother-in-law': 'madam', maid: 'mistress', sister: 'sister', girl: 'child',
  gentleman: 'sir', 'rich man': 'sir', patron: 'my lord', ambassador: 'my lord', courtier: 'sir', theologian: 'doctor', physician: 'doctor', apothecary: 'sir', alderman: 'master alderman', 'younger son': 'young sir', son: 'sir', heir: 'young sir',
  'fat knight': 'sir', 'blind man': 'old man', 'old man': 'old man', householder: 'neighbour', caller: 'stranger', borrower: 'my friend', lender: 'my friend', master: 'sir', messenger: 'fellow', petitioner: 'fellow', seller: 'friend', buyer: 'friend', patient: 'my friend', prisoner: 'sir', father: 'sir', suitor: 'sir', stranger: 'stranger', lover: 'sir', poet: 'poet',
}
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1)

// --- Which situation ------------------------------------------------------

const seed = (ideas) => {
  let n = 7
  for (const ch of ideas.map((e) => e.id).join()) n = (n * 31 + ch.charCodeAt(0)) % 9973
  return n
}
// Best first. `avoid` holds situations played lately, so that a player who
// always brings kings doesn't always get the same chair.
export function rankSituations(ideas, avoid = []) {
  const list = (ideas || []).filter(Boolean)
  const about = {}
  for (const e of list) for (const k of ideaSubjects(e)) about[k] = (about[k] || 0) + 1
  const parts = list.map(partOf)
  const tags = list.flatMap((e) => (tier(e) === 'special' ? e.tags || [] : []))
  const grave = tags.filter((t) => /tragedy|murder|guilt|grief|history/.test(t)).length
  const light = tags.filter((t) => /comedy/.test(t)).length + list.filter((e) => tier(e) !== 'special').length * 0.5
  const n = seed(list)
  return situations
    .map((sit, i) => {
      let score = ((n + i * 7) % situations.length) / situations.length
      for (const t of sit.tags) score += (about[t] || 0) * 1.5
      const wanted = parts.filter((p) => p.part)
      const got = castParts(parts, sit)
      for (const side of ['a', 'b']) if (got[side]) score += suits(sit, side, got[side].part) ? 2.5 : -1.5
      score -= 3 * (Math.min(2, wanted.length) - [got.a, got.b].filter(Boolean).length)
      if (sit.open && parts.some((p) => p.matter)) score += 1.5
      score += sit.genre === 'Tragedy' ? 2.5 * (grave - light) - 1 : sit.genre === 'Comedy' ? 0.7 * (light - grave) : 0.7 * grave
      const lately = avoid.lastIndexOf(sit.id)
      if (lately >= 0) score -= 6 + lately
      return { sit, score }
    })
    .sort((a, b) => b.score - a.score)
    .map((x) => x.sit)
}

// --- Writing it out -------------------------------------------------------

const go = ['Well?', 'Go on.', 'And?']
const praise = {
  Comedy: ['That is very fine. Is it yours?', 'Say that again, and I will write it down.'],
  History: ['That was well said. It will not help.', 'I have heard worse, in better coats.'],
  Tragedy: ['Hush.', 'Do not talk so.'],
}
const groans = [
  ['Everybody says that.', 'My grandmother said that. Nobody listened to her, either.'],
  ['I have heard that one.', 'That was old when my father said it.'],
  ['Is that the best you have?', 'They paint that on plates.'],
]
const sayings = ['There is a saying for this.', 'What is it that people say?', 'You know what they say.']

// The ideas are tried in each order, and the one that needs the fewest words
// put in between is kept, with a line of Shakespeare's last if it can be.
function write(ideas, sit, turn, alone) {
  const orders = (list) => (list.length < 2 ? [list] : list.flatMap((x, i) => orders([...list.slice(0, i), ...list.slice(i + 1)]).map((rest) => [x, ...rest])))
  let best
  for (const order of orders(ideas.map(partOf))) {
    const made = compose(order, sit, turn, alone)
    if (!best || made.cost < best.cost) best = made
  }
  return best
}

function compose(parts, sit, turn, alone) {
  const got = castParts(parts, sit)
  const names = { a: got.a?.part || sit.a, b: got.b?.part || sit.b }
  if (names.a === names.b) names[got.b && !got.a ? 'a' : 'b'] = got.a && got.b ? 'Second ' + names.b : names.a === sit.a ? sit.b : sit.a
  if (names.a === names.b) names.b = 'Stranger'
  const thing = sit.open ? parts.find((p) => p.matter) : null
  const words = {
    a: address[names.a.toLowerCase()] || names.a.toLowerCase(),
    b: address[names.b.toLowerCase()] || names.b.toLowerCase(),
    A: 'the ' + names.a.toLowerCase(),
    B: 'the ' + names.b.toLowerCase(),
    m: thing?.matter || sit.m,
  }
  // The property that stands for what they talk of. If an idea has changed
  // that, it is the like of it, or something that the yard cannot see into.
  const prop = !thing || !sit.prop ? '' : Object.keys(thingNames).find((x) => new RegExp('\\b' + x + '\\b', 'i').test(words.m)) || 'bundle'
  const swap = (s) => (prop && s ? s.replaceAll(sit.prop, prop) : s)
  const fill = (s) => capital(s.replace(/\{(\w)\}/g, (_, k) => words[k]).trim()).replace(/([.?!] )(\p{Ll})/gu, (_, stop, ch) => stop + ch.toUpperCase())
  const other = { a: 'b', b: 'a' }
  const lines = []
  const last = () => lines.findLast((l) => l.gesture === 'speak')?.side
  let cost = 0
  const add = (side, wordings, more = {}) => {
    const alts = [...new Set([].concat(wordings).filter(Boolean).map(fill))]
    const pick = turn % 2 && alts.length > 1 && !more.keep ? 1 : 0
    lines.push({ side, text: alts[pick], alts, gesture: more.gesture || 'speak', ...(more.stage && { stage: swap(more.stage) }), ...(more.id && { ideaId: more.id }), ...(more.tune && { tune: more.tune }) })
  }
  // Whoever did not speak last speaks next. If the words can only belong to
  // the one who has just spoken, the other says something short first.
  const turnTo = (side) => {
    if (last() !== side) return
    cost += 2
    add(other[side], [go[(turn + lines.length) % go.length], go[(turn + lines.length + 1) % go.length]])
  }
  const halves = (text) => text.split('...').map((half) => half.trim().split('\n').map((x) => x.trim()).filter(Boolean))
  const [open, close] = halves(sit.says), [opened, closed] = halves(sit.stage)
  const say = (row, stage) => {
    if (row.startsWith('*')) {
      // A word to the yard about the other one.
      const about = got[other[row[1]]]
      if (about?.kind === 'person') add(row[1], [about.text], { gesture: 'aside', id: about.id, stage })
      return
    }
    const [, side, gesture, text] = row.match(/^([ab])(?:\[(\w+)\])? (.*)$/)
    add(side, text.split(' | '), { gesture, stage })
  }
  const beats = parts.filter((p) => !(p.kind === 'person' && (got.a === p || got.b === p)))
  if (alone) add(sit.alone.who, sit.alone.says.split(' | '), { gesture: 'aside', stage: sit.alone.stage })
  open.forEach((row, i) => {
    if (!row.startsWith('~')) return say(row, opened[i])
    // Nothing to talk about if both ideas were the people themselves.
    if (beats.length) say(row.slice(1), opened[i])
  })
  const opening = lines.length
  const order = { move: 0, person: 1, saying: 2, song: 3, thing: 4, line: 5 }
  const weight = (p) => order[p.kind] + (p.own ? 1 : 0)
  for (let i = 1; i < beats.length; i++) cost += Math.max(0, weight(beats[i - 1]) - weight(beats[i])) * 0.7
  beats.forEach((p, i) => {
    const sideOf = got.a === p ? 'a' : got.b === p ? 'b' : ''
    const free = other[last() || 'b']
    if (p.kind === 'move') return add(free, [p.text], { gesture: p.gesture, id: p.id })
    if (p.kind === 'saying') {
      const n = (turn + i) % sayings.length
      add(free, [sayings[n], sayings[(n + 1) % sayings.length]])
      add(other[free], [p.text], { id: p.id })
      return add(free, groans[n])
    }
    if (p.kind === 'song') {
      const verse = verses['tune-' + p.tune] || verses[p.id]
      add(free, ['Sing something. It will pass the time.', 'You used to sing. Do you still?'])
      return add(other[free], verse || [p.title], { gesture: 'song', tune: p.tune, id: p.id })
    }
    if (p.kind === 'person') {
      add(free, ['And who is that, at the corner?', 'Who is that, who has been listening to us?'])
      return add(other[free], [p.text], { id: p.id })
    }
    // By the one it belongs to, by the other, or by whoever is next.
    const speaker = sideOf && p.by === 's' ? sideOf : sideOf && p.by === 'o' ? other[sideOf] : other[free]
    turnTo(other[speaker])
    add(other[speaker], [].concat(p.cue))
    add(speaker, [p.text, p.also], { id: p.id, keep: true })
  })
  // The end always begins with the same person, so the other may have to
  // answer the last idea first. Only Shakespeare is praised for it.
  const first = close[0][0]
  if (last() === first) cost += beats.at(-1)?.own ? 0 : 1
  if (last() === first) add(other[first], beats.at(-1)?.own ? praise[sit.genre] : ['And that is all you have to say?', 'I never thought of that.'])
  const ending = lines.length
  close.forEach((row, i) => say(row, closed[i]))

  const persons = [got.a, got.b].filter(Boolean)
  const title =
    persons.length > 1 ? `The ${names.a} and the ${names.b}` : persons.length ? capital(sit.named.replace('{P}', 'the ' + persons[0].part)) : sit.title
  return {
    cost,
    ends: [opening, ending],
    title,
    names,
    action: fill(sit.action),
    conflict: fill(sit.conflict),
    set: swap(sit.set),
    lines: lines.map(({ side, alts, ...line }) => ({ speaker: side === 'a' ? 0 : 1, ...line, ...(alts.length > 1 && { alts }) })),
  }
}

// A whole play with one scene in it, ready for the stage.
export function draftScene(ideas, { situationIndex = 0, situationId = null, friends = [], avoid = [], turn = 0 } = {}) {
  const list = (ideas || []).filter(Boolean).slice(0, 3)
  const ranked = rankSituations(list, avoid)
  const sit =
    ranked.find((s) => s.id === situationId) || ranked[((situationIndex % ranked.length) + ranked.length) % ranked.length]
  const roll = dice(list.map((e) => e.id).join() + sit.id + turn)
  const made = write(list, sit, turn, roll() < 0.6)
  // The doors change places in half of all scenes.
  const flip = roll() < 0.5
  if (flip) for (const l of made.lines) if (l.stage) l.stage = flipStage(l.stage)
  const play = blankPlay(made.title)
  Object.assign(play, { genre: sit.genre, confirmed: 4, setting: sit.setting, theme: sit.theme, conflict: made.conflict })
  const scene = blankScene(made.title)
  Object.assign(scene, {
    action: made.action,
    roles: [
      { name: made.names.a, motive: sit.want[0] },
      { name: made.names.b, motive: sit.want[1] },
    ],
    cast: sit.cast.map((id) => (id === 'burbage' && !friends.includes('burbage') ? 'kit' : id)),
    lines: made.lines,
    set: flip ? flipStage(made.set) : made.set,
    situation: sit.id,
    ideas: list.map((e) => e.id),
  })
  if (scene.cast[0] === scene.cast[1]) scene.cast[1] = 'hal'
  play.acts[0].text = made.action
  play.acts[0].scenes.push(scene)
  for (const e of list)
    play.sources.push({ id: e.id, sceneId: scene.id, title: e.title, field: 'Scene', source: e.source || 'Notebook', engine: 'Scene' })
  // `ends` marks where the ideas begin and end among the lines.
  return { play, scene, situation: sit, ends: made.ends }
}
