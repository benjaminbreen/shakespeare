// From one to three Notebook ideas to a playable scene, plus Stage 2 scoring,
// thematic synergy and yard reactions.
import { tier, tiers } from './inspirations.js'
import { blankPlay, blankScene, uid } from './ledger.js'
import { balladBonus, spoken } from './tunes.js'
import { situations } from './situations.js'

const normal = (s) =>
  String(s || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’‘]/g, "'")

const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '')

// --- Subjects (what makes two ideas belong together) ----------------------
export const subjectList = [
  ['love', 'Love', /\b(love|lover|lovers|bride|bridegroom|wed|wedding|marriage|courtship|kiss|heart|suitor|suitors|affection|jealous|jealousy|romance|daisies|flowers|shepherdess)\b/i],
  ['death', 'Death', /\b(death|dead|grave|graves|coffin|skull|murder|murderers|mourner|ghost|ghosts|kill|stab|poison|blood|grief|elegy|slaughter|dying|condemned|tragedy|sexton|tanner|ratsbane)\b/i],
  ['king', 'Kings & court', /\b(king|kings|queen|crown|prince|duke|lord|court|courtier|royal|throne|ambassador|council|parliament|tyrant|exile|rebel|succession|history|chronicles|plutarch|scotland)\b/i],
  ['secret', 'Secrets', /\b(secret|secrets|spy|whisper|rumour|rumours|gossip|libel|letter|curtain|eavesdrop|conspir|disguise|stolen|theft|thief|napkin|guilt|confession|sleep|watch|midnight|reckoning)\b/i],
  ['money', 'Money & debt', /\b(money|debt|debtor|creditor|moneylender|loan|forfeit|purse|penny|shillings|silver|gold|miser|merchant|rent|tax|pawn|buyer|bargain|rich|poverty|heir|will|inherit|estate|landlord|landlady|tenant|bailiff|trade|shop|custom house|stall)\b/i],
  ['theatre', 'Stage & wit', /\b(play|plays|player|players|playhouse|playwright|playgoer|stage|pit|audience|prompter|clown|fool|jest|wit|comedy|poem|poet|author|book|ovid|marlowe|lion|fiddler|song|ballad|melancholy|dedication|first line)\b/i],
  ['law', 'Law & power', /\b(law|judge|jury|beadle|constable|justice|witness|office|pardon|bill|contract|oath|promise|authority|churchwarden|alderman|mayor|parish|sermon|bishop|abbot|curate|preacher|theologian)\b/i],
  ['family', 'Family', /\b(father|mother|daughter|daughters|son|brother|sister|wife|husband|uncle|aunt|baby|child|childhood|schoolboy|family|twins|housewife|widow|nurse|youth|age|old man)\b/i],
  ['war', 'War & fortune', /\b(war|soldier|general|battle|sword|duel|fight|invasion|fortune|storm|sea|ship|island|chance|field|armour|knight|horse)\b/i],
  ['nature', 'Nature & night', /\b(snail|sheep|cattle|pig|dog|mastiff|cat|bird|swan|pigeon|gull|moth|toad|rat|wolf|camel|weasel|whale|tree|garden|gardener|snow|rain|moon|clouds|tide|river|autumn|weather|night|pastoral|ale|drink|feast|apple)\b/i],
]

export function ideaSubjects(entry) {
  if (!entry) return []
  const hay = normal([entry.title, entry.text, entry.quote, ...(entry.tags || [])].join(' '))
  const out = []
  for (const [id, , rx] of subjectList) if (rx.test(hay)) out.push(id)
  return out
}

export const subjectNames = Object.fromEntries(subjectList.map(([id, label]) => [id, label]))

// How well a set of 1–3 ideas belong together (0..15).
export function synergy(ideas) {
  const list = (ideas || []).filter(Boolean)
  if (list.length < 2) return { points: 0, shared: [], note: '' }
  const sets = list.map((e) => new Set(ideaSubjects(e)))
  const counts = new Map()
  for (const s of sets) for (const k of s) counts.set(k, (counts.get(k) || 0) + 1)
  const triples = [...counts.entries()].filter(([, n]) => n >= 3).map(([k]) => k)
  const pairs = [...counts.entries()].filter(([, n]) => n === 2).map(([k]) => k)
  if (triples.length) {
    const names = triples.slice(0, 2).map((k) => subjectNames[k].toLowerCase())
    return {
      points: 15,
      shared: triples,
      note: `All ${list.length} belong together · ${names.join(', ')}`,
    }
  }
  if (pairs.length) {
    // Two ideas share one subject = 8 pts; two separate linking pairs across 3 ideas = 12 pts.
    const linked = new Set()
    for (const k of pairs) sets.forEach((s, i) => { if (s.has(k)) linked.add(i) })
    const points = linked.size >= 3 ? 12 : pairs.length >= 2 ? 10 : 8
    const names = pairs.slice(0, 2).map((k) => subjectNames[k].toLowerCase())
    return {
      points,
      shared: pairs,
      note: linked.size >= 3
        ? `Linked across all three · ${names.join(', ')}`
        : `Two belong together · ${names.join(', ')}`,
    }
  }
  return { points: 0, shared: [], note: '' }
}

// --- Grammar helpers (clean articles, roles and clauses) ------------------
const silentH = /^(honest|honour|honor|hour|heir|heiress)/i
const consonantVowel = /^(uni(?:corn|form|on|que|t|vers)|use(?:ful|r|less)|usual|eu(?:rope|logy|nuch)|one(?:\b|-)|once\b)/i

export function indef(phrase) {
  const s = String(phrase || '').trim()
  if (!s) return ''
  if (/^(a|an|the|my|your|his|her|our|their|this|that|some|any|all|one|what|better|fresh|bad|good)\b/i.test(s)) return s
  if (/^[A-Z][a-z]+$/.test(s)) return s // Proper noun (Scotland)
  const an = (/^[aeiou]/i.test(s) && !consonantVowel.test(s)) || silentH.test(s)
  return (an ? 'an ' : 'a ') + s
}

export function definite(phrase) {
  const s = String(phrase || '').trim()
  if (!s) return ''
  if (/^(the|my|your|his|her|our|their|this|that|what|all)\b/i.test(s)) return s
  if (/^(Scotland|Fortune’s|Fortune's|England|London|Kent|Rome|Egypt|Parliament)/i.test(s)) return s
  if (/^(a|an)\s+/i.test(s)) return 'the ' + s.replace(/^(a|an)\s+/i, '')
  if (/^(better|fresh|bad|gossip|ghosts|rich men|honourable|one man)/i.test(s)) return s
  return 'the ' + s
}

// Keep proper words capitalized when turning a role name into a lowercase vocative.
const keepCap = /\b(Queen|King|Rome|Romans|Welsh|English|Egypt|Parliament|Harry|Scot|Privy|Council|Custom|House|Fleet|Christmas|Lent|Lords|Mayor)\b/g
function vocative(roleName) {
  const low = String(roleName || '').trim().toLowerCase()
  return low.replace(keepCap, (m) => cap(m))
}

// --- Classifying any Notebook entry into person / matter / twist / line ---
const personPattern = /\b(lover|debtor|schoolboy|alderman|king|tenant|soldier|bishop|judge|merchant|poet|aunt|landlady|preacher|duke|bridegroom|clerk|tinker|landlord|baby|scholar|suitor|tyrant|husband|lord|playgoer|beadle|wife|buyer|curate|servant|bride|son|carrier|guest|widow|player|author|usher|ambassador|thief|bailiff|mother-in-law|creditor|singer|steward|heir|mourner|housewife|sexton|moneylender|prompter|gambler|playwright|sister|miser|abbot|maid|theologian|patron|girl|counsellor|maidservant|man|gentleman|fool|doctor|gardener|innkeeper|physician|schoolmaster|apprentice|father|rebel|surgeon|pedlar|barber|diplomat|villain|fiddler|uncle|queen|boy|prince|churchwarden|shepherdess|witness|courtier|spy|child|daughter|constable|porter|witch|friar|knight)\b/i

const notPersonPhrase = /\b(sins|hair|grief|patience|hour|oath|will|holiday|lie|thought|sight|promise|wedding|song|sermon|bed|trade|shop|house|pit|jury|congregation|audience|citizens|romans|council|company|family|murderers|rich men|all of us|what a king|candle|coat|bell|bill|relic|map|statue|rumour|letter|purse|penny|dream|fashion|joke|feast|proposal|tax|pardon|gossip|quarrel|memory|coffin|bench|ship|wheel|ghosts|snow|abbey|river|island|kingdom|playhouse|alehouse|school|church|play|stage|sentence|world|box|nothing|line|ages|scarecrow|painting|confession|hatred|debt|loan|marriage|contract|compliment|luck|news|courtship|history|miracle|portrait|dedication|deed|secret|chance|law|belly|hair|better company|dog|cat|snail|bird|wolf|camel|weasel|whale|gods)\b/i

// Extract a short, playable role name from a person comparison label.
const roleOverrides = [
  [/condemned man[’']s sister/i, 'Sister'],
  [/general[’']s small son/i, 'General’s son'],
  [/falling lord[’']s servant/i, 'Servant'],
  [/girl dressed as a boy/i, 'Disguised girl'],
  [/girl with two suitors/i, 'Lady'],
  [/girl who has lost her wits/i, 'Maid'],
  [/man with a crown in reach/i, 'Ambitious lord'],
  [/man who would sell anything/i, 'Pedlar'],
  [/man looking for his lost brother/i, 'Stranger'],
  [/man who hopes to be thought wise/i, 'Would-be sage'],
  [/man past his best/i, 'Old man'],
  [/good duke arrested/i, 'Duke'],
  [/gentle king/i, 'King'],
  [/king with daughters/i, 'King'],
  [/king who cannot save a friend/i, 'King'],
  [/king who has lost the field/i, 'Defeated king'],
  [/king in a cell/i, 'Captive king'],
  [/king in exile/i, 'Exiled king'],
  [/king who cannot sleep/i, 'Sleepless king'],
  [/queen of egypt/i, 'Queen'],
  [/prince who was promised the crown/i, 'Prince'],
  [/rich man going to war/i, 'Captain'],
  [/rich man\b/i, 'Rich man'],
  [/old counsellor/i, 'Old counsellor'],
  [/maid of honour/i, 'Maid of honour'],
  [/maid with a quick tongue/i, 'Maid'],
  [/small boy with a dirty face/i, 'Boy'],
  [/wise fool/i, 'Wise fool'],
  [/player king/i, 'Player king'],
  [/jealous husband/i, 'Jealous husband'],
  [/deaf husband/i, 'Deaf husband'],
  [/drunken tinker/i, 'Drunken tinker'],
  [/crooked duke/i, 'Crooked duke'],
  [/country heir/i, 'Country heir'],
  [/second son/i, 'Second son'],
  [/unmarried aunt/i, 'Aunt'],
  [/rich uncle/i, 'Rich uncle'],
  [/copying clerk/i, 'Clerk'],
  [/new clerk/i, 'Clerk'],
  [/bass singer/i, 'Singer'],
  [/old abbot/i, 'Abbot'],
  [/old man/i, 'Old man'],
  [/great lord/i, 'Great lord'],
  [/fat lover/i, 'Lover'],
  [/first child/i, 'Child'],
  [/your father/i, 'Father'],
]

function extractRole(label) {
  for (const [rx, name] of roleOverrides) if (rx.test(label)) return name
  let s = label
    .replace(/^(a|an|the|your|my)\s+/i, '')
    .replace(/,.*$/, '')
    .replace(/\s+(who|with|at|in|on|before|behind|after|for|of|by|to)\b.*$/i, '')
    .trim()
  if (!s) return ''
  return cap(s)
}

function cleanMatter(label) {
  let s = String(label || '').trim()
  // Trim trailing appositives that break inside a prepositional clause.
  s = s
    .replace(/,\s*(by|to|at|comforting|escaping|waiting|years after)\b.*$/i, '')
    .replace(/^better company than /i, 'the company of ')
    .replace(/^what a king /i, 'what a king ')
    .trim()
  if (!s) return ''
  // Avoid bare singular nouns without an article unless mass/plural/proper.
  if (
    !/^(a|an|the|my|your|his|her|our|their|this|that|what|all|one|bad|fresh|honourable|rich|gossip|ghosts|scotland|fortune)/i.test(s) &&
    !/s$/.test(s)
  ) {
    s = indef(s)
  }
  return s
}

function isTwistLabel(label) {
  const s = String(label || '').trim()
  if (!s) return false
  if (/^(Scotland|Fortune)/i.test(s)) return false
  return /^[A-Z]/.test(s)
}

function isShakespeareQuote(entry) {
  if (!entry) return false
  if (tier(entry) !== 'special') return false
  if (entry.quote) return true
  if (/^“/.test(String(entry.text || '').trim())) return true
  return false
}

export function classifyIdea(entry) {
  if (!entry) return { role: 'matter', label: '', ideaId: '' }
  const title = String(entry.title || '').trim()
  const rawText = String(entry.text || '').trim().replace(/^[“"]+|[”"]+$/g, '')
  const quoteText = String(entry.quote || '').trim().replace(/^[“"]+|[”"]+$/g, '')
  const rank = tier(entry)
  const quoted = isShakespeareQuote(entry)
  const colon = title.indexOf(': ')
  const subjectPart = colon >= 0 ? title.slice(0, colon).trim() : title
  const right = colon >= 0 ? title.slice(colon + 2).trim() : ''

  // 1. Overheard street voice
  if (entry.kind === 'voice') {
    const best = quoted ? quoteText || rawText : rawText
    return {
      role: 'line',
      ideaId: entry.id,
      rank,
      quoted,
      text: best,
      asideText: rawText,
      matter: cleanMatter(title.toLowerCase()),
      entry,
    }
  }

  // 2. Book / borrowed-plot twist (e.g., "The Chronicles: Give him a wife")
  if (right && isTwistLabel(right)) {
    const clause = right.endsWith('.') ? right : right + '.'
    return {
      role: 'twist',
      ideaId: entry.id,
      rank,
      quoted,
      clause: clause.charAt(0).toLowerCase() + clause.slice(1),
      rawClause: right,
      text: quoted ? rawText : '',
      asideText: !quoted ? rawText : '',
      matter: cleanMatter(subjectPart.toLowerCase()),
      entry,
    }
  }

  // 3. Look comparison ("The spider: a moneylender", "The cat: a debt")
  if (right) {
    const personLike = personPattern.test(right) && !notPersonPhrase.test(right)
    if (personLike) {
      const roleName = extractRole(right)
      if (roleName) {
        return {
          role: 'person',
          ideaId: entry.id,
          rank,
          quoted,
          roleName,
          fullLabel: right,
          text: quoted ? rawText : '',
          asideText: !quoted && rank === 'rare' ? rawText : '',
          matter: cleanMatter(subjectPart.toLowerCase()),
          entry,
        }
      }
    }
    return {
      role: 'matter',
      ideaId: entry.id,
      rank,
      quoted,
      matter: cleanMatter(right),
      text: quoted ? rawText : '',
      asideText: !quoted && rank === 'rare' ? rawText : '',
      entry,
    }
  }

  // 4. First-thought / packet / note / person / text / gesture
  if (entry.kind === 'person') {
    return {
      role: 'person',
      ideaId: entry.id,
      rank,
      quoted,
      roleName: extractRole(title) || title,
      fullLabel: title.toLowerCase(),
      text: quoted ? rawText : '',
      asideText: rank === 'rare' ? rawText : '',
      matter: cleanMatter(title.toLowerCase()),
      entry,
    }
  }
  const cleanTitle = title.replace(/^(a|an|the)\s+/i, '').trim()
  return {
    role: 'matter',
    ideaId: entry.id,
    rank,
    quoted,
    matter: cleanMatter(cleanTitle ? indef(cleanTitle.toLowerCase()) : 'a strange rumour'),
    text: quoted ? rawText : entry.kind === 'text' ? rawText : '',
    asideText: !quoted && rank === 'rare' ? rawText : '',
    entry,
  }
}

// --- Tracking ideas already used in earlier scenes ------------------------
export function usedIdeaIds(plays, excludeSceneId = null) {
  const used = new Set()
  for (const p of plays || []) {
    for (const act of p.acts || []) {
      for (const sc of act.scenes || []) {
        if (excludeSceneId && sc.id === excludeSceneId) continue
        if (sc.ideas) for (const id of sc.ideas) used.add(id)
        for (const l of sc.lines || []) if (l.ideaId) used.add(l.ideaId)
      }
    }
    for (const src of p.sources || []) {
      if (src.id && (!excludeSceneId || src.sceneId !== excludeSceneId)) used.add(src.id)
    }
  }
  return used
}

// --- Auto-picking up to 3 best unused ideas that belong together ----------
export function pickIdeas(book, plays = [], count = 3) {
  const usable = (book || []).filter((e) => e && e.kind !== 'tune')
  if (!usable.length) return []
  const used = usedIdeaIds(plays)
  const rankWeight = (e) => {
    const base = { special: 15, rare: 8, ordinary: 2 }[tier(e)] || 2
    return used.has(e.id) ? base * 0.45 : base
  }
  const sorted = [...usable].sort((a, b) => rankWeight(b) - rankWeight(a))
  const chosen = [sorted[0]]
  const taken = new Set([sorted[0].id])
  while (chosen.length < Math.min(count, sorted.length)) {
    let best = null,
      bestScore = -Infinity
    const chosenSubjects = new Set(chosen.flatMap(ideaSubjects))
    const chosenRoles = new Set(chosen.map((e) => classifyIdea(e).role))
    for (const e of sorted) {
      if (taken.has(e.id)) continue
      const subs = ideaSubjects(e)
      const shared = subs.filter((s) => chosenSubjects.has(s)).length
      const role = classifyIdea(e).role
      const variety = chosenRoles.has(role) ? 0 : 2.5
      const score = rankWeight(e) + shared * 6 + variety
      if (score > bestScore) {
        bestScore = score
        best = e
      }
    }
    if (!best) break
    chosen.push(best)
    taken.add(best.id)
  }
  return chosen
}

// --- Picking the best-fitting situation for a set of ideas ----------------
export function rankSituations(ideas) {
  const subs = new Set((ideas || []).flatMap(ideaSubjects))
  const info = (ideas || []).map(classifyIdea)
  const hasTwist = info.some((x) => x.role === 'twist')
  return situations
    .map((sit, index) => {
      let score = 0
      for (const t of sit.tags) if (subs.has(t)) score += 3
      if (hasTwist && (sit.id === 'rivals-part' || sit.id === 'borrowed-crown' || sit.id === 'wrong-letter')) score += 1
      return { sit, index, score }
    })
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((x) => x.sit)
}

// --- Drafting a complete playable scene (saved as a 1-scene play) ---------
export function draftScene(ideas, { situationIndex = 0, situationId = null, friends = [] } = {}) {
  const list = (ideas || []).filter(Boolean).slice(0, 3)
  const ranked = rankSituations(list)
  const sit =
    (situationId && situations.find((s) => s.id === situationId)) ||
    ranked[((situationIndex % ranked.length) + ranked.length) % ranked.length]

  const parsed = list.map(classifyIdea)
  const people = parsed.filter((x) => x.role === 'person')
  const matters = parsed.filter((x) => x.role === 'matter')
  const twists = parsed.filter((x) => x.role === 'twist')
  const voices = parsed.filter((x) => x.role === 'line')

  // Assign two distinct role names (never repeated!).
  let first = people[0]?.roleName || sit.defaults.first
  let firstIdeaId = people[0]?.ideaId || null
  let second = people[1]?.roleName || sit.defaults.second
  let secondIdeaId = people[1]?.ideaId || null
  if (first.toLowerCase() === second.toLowerCase()) {
    if (people[0] && !people[1]) {
      // First person matched the situation's default second role; swap to default first.
      second = sit.defaults.first.toLowerCase() === first.toLowerCase() ? 'Stranger' : sit.defaults.first
    } else {
      second = 'Other ' + second.toLowerCase()
    }
  }

  // Assign the best line: Brilliant Shakespeare quote first, then an overheard spoken line.
  // Distinctive look remarks belong aside to the yard (not as direct dialogue).
  const brilliant = parsed.find((x) => x.quoted && x.text)
  const spokenVoice = voices.find((x) => x.text)
  const bestCandidate = brilliant || spokenVoice || null
  const best = bestCandidate
    ? {
        text: bestCandidate.text,
        ideaId: bestCandidate.ideaId,
        quoted: !!bestCandidate.quoted,
      }
    : null

  // Assign the aside remark to the yard (preferring a Distinctive observation).
  const asideCandidate =
    parsed.find((x) => x.asideText && x.ideaId !== best?.ideaId && x.rank === 'rare') ||
    parsed.find((x) => x.asideText && x.ideaId !== best?.ideaId) ||
    null
  const aside = asideCandidate ? { text: asideCandidate.asideText, ideaId: asideCandidate.ideaId } : null

  // If the first person's idea supplied the aside remark (which describes them) and
  // we have a second person, let the second person speak first so they deliver the aside about them.
  if (aside && people.length >= 2 && aside.ideaId === people[0].ideaId) {
    ;[first, second] = [second, first]
    ;[firstIdeaId, secondIdeaId] = [secondIdeaId, firstIdeaId]
  }

  // Assign the matter between them (only from matter or overheard voice ideas, else the situation's own).
  const matterEntry = matters[0] || voices[0] || null
  const matter = matterEntry?.matter || sit.defaults.matter
  const matterIdeaId = matterEntry?.ideaId || null

  // Assign plot twist if any book idea was picked.
  const twist = twists[0] ? { clause: twists[0].clause, ideaId: twists[0].ideaId } : null

  const ctx = {
    first,
    second,
    firstLow: vocative(first),
    secondLow: vocative(second),
    aFirst: indef(vocative(first)),
    aSecond: indef(vocative(second)),
    theFirst: definite(vocative(first)),
    theSecond: definite(vocative(second)),
    matter,
    theMatter: definite(matter),
    best,
    aside,
    twist,
    firstIdeaId,
    secondIdeaId,
    matterIdeaId,
  }

  const lines = sit.build(ctx)

  // Make sure every picked idea has credit on at least one line so credit
  // survives editing even if all three ideas were the same kind.
  const credited = new Set(lines.map((l) => l.ideaId).filter(Boolean))
  for (const item of parsed) {
    if (credited.has(item.ideaId)) continue
    const open = lines.find((l) => l.gesture === 'speak' && !l.ideaId)
    if (open) {
      open.ideaId = item.ideaId
      credited.add(item.ideaId)
    }
  }

  const burbage = friends.includes('burbage')
  const defaultCast = sit.cast.map((id) => (id === 'burbage' && !burbage ? 'kit' : id))

  const play = blankPlay(sit.title)
  Object.assign(play, {
    genre: sit.genre,
    confirmed: 4,
    setting: sit.setting,
    theme: sit.theme,
    conflict: sit.conflict,
  })
  const scene = blankScene(sit.title)
  scene.action = sit.action(ctx)
  scene.roles = [
    { name: first, motive: sit.defaults.motive0 },
    { name: second, motive: sit.defaults.motive1 },
  ]
  scene.cast = defaultCast
  scene.lines = lines
  scene.situation = sit.id
  scene.ideas = list.map((e) => e.id)
  play.acts[0].text = scene.action
  play.acts[0].scenes.push(scene)
  for (const e of list) {
    play.sources.push({
      id: e.id,
      sceneId: scene.id,
      title: e.title,
      field: 'Scene',
      source: e.source || 'Notebook',
      engine: 'Scene draft',
    })
  }
  return { play, scene, situation: sit }
}

// --- Stage 2 Scoring (45 ideas + 15 synergy + 30 casting + 10 practice) ---
export function scoreScene(book, plays, play, scene, pair) {
  const entries = new Map((book || []).map((e) => [e.id, e]))
  const earlier = usedIdeaIds(plays, scene?.id)

  // Collect all credited ideas that still stand in this scene (on lines or scene.ideas or sources).
  // Credit stays attached to a line even after every word is rewritten.
  const ids = new Set()
  for (const l of scene?.lines || []) {
    if (l.ideaId && (l.text?.trim() || l.tune)) ids.add(l.ideaId)
  }
  for (const id of scene?.ideas || []) {
    if (ids.size < 3 && (scene?.lines || []).some((l) => l.text?.trim() || l.tune)) ids.add(id)
  }
  for (const src of play?.sources || []) {
    if (src.id && (!src.sceneId || src.sceneId === scene?.id)) ids.add(src.id)
  }

  const rawItems = []
  for (const id of ids) {
    const entry = entries.get(id)
    if (!entry) continue
    const rank = tier(entry)
    const base = { special: 15, rare: 8, ordinary: 2 }[rank] || 2
    const reused = earlier.has(id)
    const points = reused ? Math.floor(base / 2) : base
    rawItems.push({
      id,
      title: entry.title,
      rank,
      base,
      reused,
      points,
      subjects: ideaSubjects(entry),
      entry,
    })
  }
  rawItems.sort((a, b) => b.points - a.points)
  const items = rawItems.slice(0, 3)
  const ideasPoints = Math.min(45, items.reduce((sum, x) => sum + x.points, 0))

  // Synergy (0..15)
  const syn = synergy(items.map((x) => x.entry))
  const synergyPoints = syn.points

  // Casting fit (0..30)
  const p0 = pair?.[0],
    p1 = pair?.[1]
  const comic = /comedy|interlude/i.test(play?.genre || '')
  const actors = [p0, p1].filter(Boolean)
  const ratingPts = actors.length
    ? Math.round((actors.reduce((s, p) => s + (p.rating || 0.6), 0) / actors.length) * 18)
    : 0
  const fitCount = actors.filter((p) =>
    (comic ? /comedy|wit|asides|physical/i : /leading|verse|lovers/i).test(p.skill || ''),
  ).length
  const burbagePts = actors.some((p) => p.id === 'burbage') ? 5 : 0
  const songPts = balladBonus(scene?.lines || [], actors) ? 4 : 0
  const physicalPts =
    (scene?.lines || []).some((l) => l.gesture !== 'speak' && l.gesture !== 'silent') &&
    actors.some((p) => /physical/i.test(p.skill || ''))
      ? 2
      : 0
  const castPoints = Math.min(30, ratingPts + fitCount * 4 + burbagePts + songPts + physicalPts)

  // Practice (0..10)
  const takes = Number.isSafeInteger(scene?.takes) ? scene.takes : 0
  const practicePoints = Math.min(10, takes * 2)

  const total = Math.max(0, Math.min(100, ideasPoints + synergyPoints + castPoints + practicePoints))
  return {
    total,
    ideas: ideasPoints,
    synergy: synergyPoints,
    synergyNote: syn.note,
    sharedSubjects: syn.shared,
    cast: castPoints,
    practice: practicePoints,
    takes,
    items,
  }
}

// --- Yard reaction per line (shown after at least 1 performance) ----------
export function yardReaction(line, { book, play, sharedSubjects = [] } = {}) {
  const text = String(line?.text || '').trim()
  if (!text && !line?.tune) return 'coughed'
  const comic = /comedy|interlude|pastoral/i.test(play?.genre || '')
  const entry = line?.ideaId ? (book || []).find((e) => e.id === line.ideaId) : null
  if (entry) {
    const rank = tier(entry)
    // A Common idea gets the cough (motivating better ideas).
    if (rank === 'ordinary') return 'coughed'
    if (line.quoted || rank === 'special') {
      const funny = comic || (entry.tags || []).some((t) => /comedy|wit|folly|drink/i.test(t))
      return funny ? 'laughed' : 'listened'
    }
    // Distinctive idea
    if (/^\((?:to the yard|aside)\)/i.test(text) || comic) return 'laughed'
    return 'listened'
  }
  if (!spoken(line)) return line.gesture === 'silent' ? 'listened' : 'laughed'
  if (line.tune) return 'listened'
  if (/^\((?:to the yard|aside)\)/i.test(text)) return 'laughed'
  if (text.length < 14 && !sharedSubjects.length) return 'coughed'
  return comic && /[?!]/.test(text) ? 'laughed' : 'listened'
}
