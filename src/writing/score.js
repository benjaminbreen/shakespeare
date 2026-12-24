import { tier } from './inspirations.js'
import { sings } from './tunes.js'
import { likeness, quotation } from './parts.js'

// What an idea is about. Animals and weather are not on the list: a snail and
// a sheep don't belong together because both are out of doors. A Distinctive
// idea is read by its own words, since its tags describe what Will was looking
// at (the snail that is a debtor is tagged for the snail that is a lover).
const about = {
  love: /\b(loves?|loved|lovers?|bride|bridegroom|wed|wedding|wedlock|marriage|marry|kiss|suitors?|courtship|sweetheart|jealous|wooing|proposal|yes on tuesday|curate|dowry|romeo|juliet)\b/,
  death: /\b(death|dead|die|dies|died|dying|deathbed|graves?|coffin|skull|murder|murderers|mourner|ghosts?|kill|killed|poison|sexton|slaughter\w*|butcher\w*|elegy|stabbing|widow|funeral|buried|burying|condemned|last night)\b/,
  power: /\b(kings?|queens?|crowns?|crowned|princes?|duke|lords?|court|courtier|throne|tyrant|council|parliament|rebel|romans?|rome|caesar|authority|bishop|alderman|patron|ambassador|diplomat|usher|beadle|empire|kingdom|magistrate|scotland|abbot|privy|exile)\b/,
  money: /\b(money|debts?|debtor|creditor|moneylender|usurers?|usury|broker|loan|forfeit|purse|penny|pence|sixpence|twopence|shillings?|pounds?|gold|miser|merchant|rent|quarter day|landlord|landlady|tenant|tax|bailiff|buyer|bargain|rich|poor|poverty|heir|will|wages|paid|pay|gambler|gamester|charge|cheaper|bill|customer|stall|shop|mercer|innkeeper)\b/,
  secret: /\b(secrets?|spy|whisper|rumours?|gossip|letters?|curtain|disguise\w*|dressed as|conceal\w*|stolen|thief|confession|witness|opened|contract|compliment|plan|nobody (?:has|will|knows)|behind)\b/,
  law: /\b(law|laws|lawyers?|judge|jury|foreman|constable|beadle|justice|witness|pardon|contract|parliament|chancery|prison|prisoner|stocks|magistrate|sentence|bill in|clerk|watch|churchwarden|forfeit|thief)\b/,
  war: /\b(wars?|soldiers?|general|battle|sword|armour|invasion|field|crispian\w*|fight|flood|siege|mercenary|spain|scars)\b/,
  family: /\b(fathers?|mothers?|mother-in-law|daughters?|sons?|brothers?|sisters?|wife|wives|husband|uncle|aunt|baby|child|children|family|twins|grandfather|widow|heir|housewife|young one)\b/,
  theatre: /\b(plays?|players?|playhouse|playwright|playgoer|stage|pit|gallery|audience|prompter|author|poets?|actor|acts?|scene|speech|clown|yard|revels|weavers|fiddler|singer|ballad|line|full house|parts|house has gone home|pageant)\b/,
  folly: /\b(fools?|foolish|joke|wit|clown|laughs?|laughed|funny|drunken|tinker|wise|mistake|ass|scarecrow|fashion|hats?|sleeves|gull|geck|steward|overslept|lodger|swine)\b/,
  time: /\b(time|years?|days?|hours?|old|age|ages|aged|youth|young|yesterday|morning|winter|summer|autumn|august|october|last|first|again|memory|remember\w*|for ever|eleven|midnight|twilight|ten years)\b/,
  night: /\b(night|midnight|dark|dusk|sleep|dreams?|moon|candle|lantern|ghosts?|stairs?|asleep|awake|bed)\b/,
  faith: /\b(god|gods|heaven|church|churchwarden|bishop|parson|preacher|sermon|saints?|relic|miracle|abbey|abbot|choirs|theologian|prayer\w*|pray|priest\w*|parish|curate|friar|witch\w*|lent|devil|charitable|congregation|scripture)\b/,
}
const tagged = {
  love: 'love marriage courtship jealousy', death: 'death murder ghost blood poison plague', power: 'king queen court order rebellion prince crown rome', money: 'money poverty debt',
  secret: 'secret disguise lies letter espionage', law: 'law prison', war: 'war soldier', family: 'family father childhood twins', theatre: 'theatre poet verse player marlowe',
  folly: 'folly fool dream drink', time: 'time age memory', night: 'night sleep', faith: 'religion witches fairies mercy omen',
}
export const subjectNames = {
  love: 'Love', death: 'Death', power: 'Power', money: 'Money', secret: 'Secrets', law: 'The law', war: 'War', family: 'Family',
  theatre: 'The stage', folly: 'Folly', time: 'Time', night: 'Night', faith: 'Faith',
}
const byTag = Object.fromEntries(Object.entries(tagged).flatMap(([k, words]) => words.split(' ').map((w) => [w, k])))
const known = new WeakMap()

export function ideaSubjects(e) {
  if (!e) return []
  if (known.has(e)) return known.get(e)
  const found = new Set()
  const label = likeness(e)
  const brilliant = tier(e) === 'special'
  const words = [label || e.title, e.text, brilliant ? e.quote : ''].join(' ').toLowerCase().replace(/’/g, "'")
  for (const [key, test] of Object.entries(about)) if (test.test(words)) found.add(key)
  if (brilliant || !label || !found.size)
    for (const t of e.tags || []) if (byTag[t.toLowerCase()]) found.add(byTag[t.toLowerCase()])
  const out = [...found]
  known.set(e, out)
  return out
}

// How well the ideas belong together, up to 15: all three on one subject, or
// one of them linking the other two, or only a pair.
export function synergy(ideas) {
  const list = (ideas || []).filter(Boolean)
  const nothing = { points: 0, shared: [], note: '' }
  if (list.length < 2) return nothing
  const count = {}
  for (const e of list) for (const k of ideaSubjects(e)) count[k] = (count[k] || 0) + 1
  const shared = Object.keys(count).filter((k) => count[k] > 1).sort((a, b) => count[b] - count[a])
  if (!shared.length) return nothing
  const name = (keys) => keys.slice(0, 2).map((k) => subjectNames[k].toLowerCase()).join(' and ')
  const all = shared.filter((k) => count[k] > 2)
  if (all.length) return { points: 15, shared: all, note: 'All three are about ' + name(all) }
  const linked = list.filter((e) => ideaSubjects(e).some((k) => count[k] > 1))
  if (linked.length > 2) return { points: 12, shared, note: 'One of them links the other two: ' + name(shared) }
  return { points: 8, shared, note: (list.length > 2 ? 'Two of them are about ' : 'Both are about ') + name(shared) }
}

// Ideas already spent in another scene, which count for half.
export function usedIdeaIds(plays, besides = null) {
  const used = new Set()
  for (const p of plays || []) {
    for (const act of p.acts || [])
      for (const s of act.scenes || []) if (s.id !== besides) for (const l of s.lines || []) if (l.ideaId) used.add(l.ideaId)
    for (const q of p.sources || []) if (q.id && q.engine !== 'Scene' && q.sceneId && q.sceneId !== besides) used.add(q.id)
  }
  return used
}

const worth = { special: 15, rare: 8, ordinary: 2 }
// What an idea brings to a scene, for the shelf and the suggestion box. A
// packet is a whole plot, and counts by what is taken from it.
export function ideaWorth(e) {
  if (!e || e.packet || e.kind === 'packet') return ''
  const on = ideaSubjects(e).slice(0, 2).map((k) => subjectNames[k].toLowerCase()).join(' and ')
  return 'Worth ' + worth[tier(e)] + ' in a scene.' + (on ? ' About ' + on + '.' : '')
}

const spokenLines = (scene) => (scene?.lines || []).filter((l) => l.text?.trim() || l.tune)

// 45 for the ideas, 15 for how well they belong together, 30 for the players
// and 10 for practice. An idea counts while a line that came from it is still
// in the scene, whatever has been done to the words.
export function scoreScene(book, plays, play, scene, pair) {
  const entries = new Map((book || []).map((e) => [e.id, e]))
  const lines = spokenLines(scene)
  const ids = new Set(lines.map((l) => l.ideaId).filter(Boolean))
  // Plays written before ideas were kept on the line, or by hand.
  for (const q of play?.sources || [])
    if (q.id && q.engine !== 'Scene' && lines.length && (!q.sceneId || q.sceneId === scene?.id)) ids.add(q.id)
  const before = usedIdeaIds(plays, scene?.id)
  const items = [...ids]
    .map((id) => entries.get(id))
    .filter(Boolean)
    .map((entry) => {
      const rank = tier(entry)
      const reused = before.has(entry.id)
      return { id: entry.id, title: entry.title, rank, reused, points: reused ? Math.floor(worth[rank] / 2) : worth[rank], entry }
    })
    .sort((a, b) => b.points - a.points)
    .slice(0, 3)
  const ideas = items.reduce((n, x) => n + x.points, 0)
  const both = synergy(items.map((x) => x.entry))
  const actors = (pair || []).filter(Boolean)
  const comic = /comedy|interlude|pastoral/i.test(play?.genre || '')
  const fits = actors.filter((p) => (comic ? /comedy|wit|asides/i : /leading|verse|lovers/i).test(p.skill || '')).length
  const singer = lines.some((l) => sings(l) && l.text.trim() && actors[l.speaker]?.skill === 'Ballads')
  const tumbler = lines.some((l) => ['double', 'stumble', 'bow', 'shrug'].includes(l.gesture) && /physical/i.test(actors[l.speaker]?.skill || ''))
  const whisperer = lines.some((l) => l.gesture === 'aside' && /asides/i.test(actors[l.speaker]?.skill || ''))
  const rating = actors.length ? (actors.reduce((n, p) => n + (p.rating || 0.6), 0) / actors.length) * 20 : 0
  const cast = Math.min(30, Math.round(rating) + fits * 3 + (singer ? 3 : 0) + (tumbler ? 3 : 0) + (whisperer ? 3 : 0))
  const takes = Number.isSafeInteger(scene?.takes) ? scene.takes : 0
  const practice = Math.min(10, takes * 2)
  return {
    total: Math.min(100, ideas + both.points + cast + practice),
    ideas, synergy: both.points, synergyNote: both.note, sharedSubjects: both.shared, cast, practice, takes, items,
  }
}

// How the yard takes a line, shown once the scene has been played.
export function yardReaction(line, { book, play } = {}) {
  const text = String(line?.text || '').trim()
  if (line?.tune) return 'listened'
  if (!text) return ''
  const comic = !/tragedy|history/i.test(play?.genre || '')
  const from = line.ideaId ? (book || []).find((e) => e.id === line.ideaId) : null
  if (from) {
    if (tier(from) === 'ordinary') return 'coughed'
    const funny = (from.tags || []).some((t) => /comedy|wit|folly|fool|drink/i.test(t))
    if (quotation(from)) return funny && comic ? 'laughed' : 'listened'
    return comic || line.gesture === 'aside' ? 'laughed' : 'listened'
  }
  if (['double', 'stumble', 'shrug', 'bow'].includes(line.gesture)) return comic ? 'laughed' : 'listened'
  if (line.gesture === 'silent') return 'listened'
  // A long speech that comes from nothing he noticed.
  return text.length > 170 ? 'coughed' : ''
}
