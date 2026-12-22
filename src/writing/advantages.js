import { tier, subjects } from './inspirations.js'
import { titleKeys } from './ledger.js'
import { spoken } from './tunes.js'

// Game rules for a rehearsal. The same rule supplies the hint in the book
// and evaluates the words, choice of play and particular performer on stage.
const talents = {
  court: {
    hint: 'Court secrets sharpen a motive or predicament in a history, at risk of offence.',
    fields: /^(Motive|Predicament|What changes\?)$/,
    genre: /History/i,
    skill: /Asides|Leading/i,
    risk: 1,
  },
  secret: {
    hint: 'A hidden motive or predicament lends suspense. Try a comic aside.',
    fields: /^(Motive|Predicament|Speech)$/,
    genre: /Comedy/i,
    skill: /Asides|Wit/i,
  },
  movement: {
    hint: 'A comic direction lands best with a player skilled in physical comedy.',
    fields: /^Direction$/,
    genre: /Comedy|Interlude/i,
    skill: /Physical/i,
  },
  grief: {
    hint: 'A tragic speech or predicament carries more weight with a strong lead.',
    fields: /^(Speech|Predicament|Motive)$/,
    genre: /Tragedy/i,
    skill: /Leading|Verse/i,
  },
  verse: {
    hint: 'Lends grace to a love speech. Try a verse player in a pastoral.',
    fields: /^Speech$/,
    genre: /Pastoral|Comedy/i,
    skill: /Verse|Lovers|Ballads/i,
  },
  wit: {
    hint: 'A quick-witted player can win the yard with a comic speech.',
    fields: /^Speech$/,
    genre: /Comedy|Interlude/i,
    skill: /Comedy|Wit/i,
  },
  dream: {
    hint: 'A dream makes a strong turn in a scene or act of free invention.',
    fields: /^(What changes\?|Act [IV]+)$/,
    genre: /Free invention|Pastoral/i,
    skill: /Verse/i,
  },
  character: {
    hint: 'Gives a leading role a sharper motive, especially in a history.',
    fields: /^(Role [12]|Motive)$/,
    genre: /History|Tragedy/i,
    skill: /Leading/i,
  },
  place: {
    hint: 'Grounds the setting or scene in a particular place. Try a pastoral.',
    fields: /^(Setting|What changes\?)$/,
    genre: /Pastoral|History/i,
    skill: /Lovers|Verse/i,
  },
  prop: {
    hint: 'A well-timed prop can turn a comic scene or direction.',
    fields: /^(Direction|What changes\?)$/,
    genre: /Comedy|Interlude/i,
    skill: /Physical/i,
  },
  memory: {
    hint: 'Deepens the central question or a character’s motive in a tragedy.',
    fields: /^(Central question|Motive)$/,
    genre: /Tragedy/i,
    skill: /Leading|Lovers/i,
  },
}
function talent(entry) {
  const types = subjects(entry)
  const tags = [entry.title, ...(entry.tags || [])].join(' ')
  if (types.includes('secrets'))
    return /\b(court|courtier|royal|crown|king|queen|political)\b/i.test(tags)
      ? talents.court
      : talents.secret
  if (types.includes('gestures')) return talents.movement
  if (types.includes('dreams')) return talents.dream
  if (/\b(tragedy|death|murder|revenge|grief)\b/i.test(tags)) return talents.grief
  if (/\b(comedy|insult|wit|parrot)\b/i.test(tags)) return talents.wit
  if (types.includes('texts') || entry.id?.startsWith('translation-')) return talents.verse
  if (types.includes('people')) return talents.character
  if (types.includes('dialogue')) return talents.wit
  if (types.includes('places')) return talents.place
  if (types.includes('objects')) return talents.prop
  return talents.memory
}

// Ideas that can lift a scene. A packet is a whole plot, and counts by what
// is taken from it.
const telling = (entry) => tier(entry) !== 'ordinary' && !entry.packet && entry.kind !== 'packet'

export function advantage(entry) {
  return telling(entry) ? talent(entry).hint : ''
}

const key = (field, value) => field + '\0' + value.trim().replace(/\s+/g, ' ')

// Look up the actual words under their credited field. Reordering a cue
// preserves the credit. Replacing it or moving it out of this scene removes it.
function currentWords(play, scene, pair) {
  const words = new Map()
  function put(field, value, performers = pair) {
    if (!value?.trim()) return
    const id = key(field, value)
    if (!words.has(id)) words.set(id, new Set())
    for (const actor of performers) words.get(id).add(actor)
  }
  for (const field of ['title', 'genre', 'setting', 'theme', 'conflict']) put(titleKeys[field], play[field])
  const act = play.acts.findIndex((a) => a.scenes.includes(scene))
  if (act !== -1) put(titleKeys['act' + (act + 1)], play.acts[act].text)
  put('What changes?', scene.action)
  scene.roles.forEach((role, i) => {
    put('Role ' + (i + 1), role.name, [pair[i]])
    put('Motive', role.motive, [pair[i]])
  })
  for (const line of scene.lines) {
    put(spoken(line) ? 'Speech' : 'Direction', line.text, [pair[line.speaker]])
    if (line.gesture === 'song') put('Song words', line.text, [pair[line.speaker]])
  }
  return words
}

export function rareAppeal(book, play, scene, pair) {
  const best = new Map()
  if (play.sources.length) {
    const entries = new Map(book.map((e) => [e.id, e]))
    const active = currentWords(play, scene, pair)
    for (const source of play.sources) {
      if (!source.value || (source.sceneId && source.sceneId !== scene.id)) continue
      const entry = entries.get(source.id)
      if (!entry || !telling(entry)) continue
      const id = key(source.field, source.value)
      const players = active.get(id)
      if (!players) continue
      const rule = talent(entry)
      if (!best.has(entry.id))
        best.set(entry.id, { title: entry.title, uses: new Set(), points: 0, risk: rule.risk || 0 })
      const item = best.get(entry.id)
      if (item.uses.has(id)) continue
      item.uses.add(id)
      const fit = rule.fields.test(source.field)
      const genre = fit && rule.genre.test(play.genre)
      const actor = fit && Array.from(players).find((p) => p && rule.skill.test(p.skill))
      const points = 1 + (fit ? 2 : 0) + (genre ? 1 : 0) + (actor ? 1 : 0) + (tier(entry) === 'special' ? 2 : 0)
      if (points <= item.points) continue
      item.points = points
      const field = source.field === 'What changes?' ? 'Scene' : source.field
      item.reason = fit
        ? [field, genre && play.genre, actor && actor.name].filter(Boolean).join(' · ')
        : rule.hint
    }
  }
  const items = Array.from(best.values(), (item) => ({
    ...item,
    uses: item.uses.size,
    points: item.points + Number(item.uses.size > 1),
  }))
  const total = items.reduce((n, item) => n + item.points, 0)
  const risk = items.reduce((n, item) => n + item.risk, 0)
  return { items, total, risk, bonus: Math.min(12, total) - risk }
}
