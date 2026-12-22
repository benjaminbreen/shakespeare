// Derived from the original entry. Old archives keep their kind, text and tags.
export const tiers = ['ordinary', 'rare', 'special']
export const categories = [
  'people',
  'places',
  'secrets',
  'dialogue',
  'gestures',
  'tunes',
  'objects',
  'texts',
  'memories',
  'dreams',
]
export const tier = (e) =>
  e.packet || e.kind === 'packet' || e.rarity === 'special'
    ? 'special'
    : e.rarity === 'rare'
      ? 'rare'
      : 'ordinary'
export const cap = (v) => v.charAt(0).toUpperCase() + v.slice(1)
export const marks = { ordinary: '', rare: '✦', special: '❖' }
// What the three ranks are called on the page.
export const rankNames = { ordinary: 'Commonplace', rare: 'Distinctive', special: 'Brilliant' }
const normal = (s) =>
  String(s || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’‘]/g, "'")
const byKind = {
  person: 'people',
  place: 'places',
  voice: 'dialogue',
  gesture: 'gestures',
  tune: 'tunes',
  text: 'texts',
  note: 'memories',
  packet: 'texts',
  observation: 'objects',
}
const terms = {
  people: /^(person|people|character|knight|merchant|actor)$/,
  places: /^(place|places|setting|city|parish)$/,
  secrets: /^(secrets?|stolen|theft|confidence|conspiracy|eavesdropping|spy|rumou?rs?)$/,
  dialogue: /^(dialogue|speech|voice|line|quotation)$/,
  gestures: /^(gestures?|movement|motion)$/,
  tunes: /^(tunes?|music|songs?)$/,
  objects: /^(objects?|animals?|nature|props?|flowers?|snail|parrot)$/,
  texts: /^(texts?|letter|manuscript|playbook|book|poem|pamphlet|libel)$/,
  memories: /^(memory|memories|experience|note|recollection|rehearsal)$/,
  dreams: /^(dreams?|nightmare|vision)$/,
}
export function subjects(e) {
  const result = new Set()
  const main =
    { dream: 'dreams', dispatch: 'secrets', 'lost-play': 'memories', whisper: 'secrets' }[e.id] ||
    byKind[e.kind] ||
    'memories'
  result.add(main)
  if (e.kind === 'voice') result.add('dialogue')
  if (e.kind === 'packet' && e.id !== 'dream') result.add('texts')
  for (const tag of e.tags || []) {
    const word = normal(tag).trim()
    for (const cat of categories) if (terms[cat].test(word)) result.add(cat)
  }
  return [...result]
}
export const orders = {
  auto: 'Automatic',
  recent: 'Most recent',
  value: 'Most valuable',
  relevance: 'Most relevant',
  title: 'Alphabetical',
  least: 'Least used',
  star: 'Favourites first',
}
const matches = {
  title: ['texts', 'people', 'objects', 'dreams'],
  genre: ['texts', 'dreams', 'memories'],
  setting: ['places', 'dreams', 'objects'],
  theme: ['memories', 'secrets', 'dreams', 'texts'],
  conflict: ['secrets', 'people', 'dialogue'],
  scene: ['secrets', 'memories', 'gestures', 'places'],
  character: ['people', 'dialogue'],
  motive: ['secrets', 'people', 'memories'],
  dialogue: ['dialogue', 'texts', 'secrets'],
  direction: ['gestures', 'objects', 'places'],
  plot: ['secrets', 'texts', 'dreams', 'memories'],
}
const themes = [
  /inherit|will\b|heir|estate|succession|legacy/,
  /\bking|crown|throne|royal|queen|court|history|ruler|princes?\b|knight/,
  /affection|lover?|bride|wed|marriage|romance|heart/,
  /sword|duel|anger|revenge|blood|death|murder|tragedy|war\b/,
  /disguise|costume|mistaken|twin|comedy|fool|jest|wit\b/,
  /dream|spirit|fantasy|nightmare|fairy|vision/,
  /money|silver|debt|price|purse|gold|credit/,
  /garden|pastoral|flower|country|wood|forest|nature/,
  /secret|spy|plot|conspir|letter|treason|intrigue/,
]
const tokens = (s) =>
  new Set(
    normal(s)
      .match(/[\p{L}]{4,}/gu)
      ?.filter(
        (t) =>
          ![
            'with',
            'from',
            'will',
            'what',
            'where',
            'that',
            'then',
            'this',
            'when',
            'which',
            'them',
            'have',
            'they',
            'their',
            'does',
            'into',
            'after',
            'about',
            'your',
            'before',
            'there',
          ].includes(t),
      ),
  )
function ranker(p, field, scene) {
  const story = normal(
    [
      p.title,
      p.genre,
      p.setting,
      p.theme,
      p.conflict,
      ...(p.acts || []).map((a) => a.text),
      scene?.title,
      scene?.action,
      ...(scene?.roles || []).flatMap((r) => [r.name, r.motive]),
    ].join(' '),
  )
  const shared = themes.filter((r) => r.test(story))
  const active = tokens(story)
  const preferred = matches[field] || matches.plot
  return ({ e, cats, uses }) => {
    const topic = normal([e.title, e.text, e.place, ...e.tags].join(' '))
    let score = (e.packet?.[field] ? 5 : 0) + (e.star ? 1 : 0)
    const place = preferred.findIndex((cat) => cats.includes(cat))
    if (place >= 0) score += place === 0 ? 8 : 4
    for (const r of shared) if (r.test(topic)) score += 5
    for (const t of tokens(topic)) if (active.has(t)) score += 2
    return score - Math.min(uses, 3)
  }
}
export function catalogue(
  book,
  {
    play = {},
    scene,
    field = '',
    sort = 'auto',
    subject = '',
    search = '',
    only = '',
    favourites = false,
  } = {},
) {
  const counts = { ordinary: 0, rare: 0, special: 0 },
    used = new Map()
  for (const ref of play.sources || []) if (ref.id) used.set(ref.id, (used.get(ref.id) || 0) + 1)
  for (const act of play.acts || [])
    for (const scene of act.scenes)
      for (const line of scene.lines) {
        if (!line.tune) continue
        const id = 'tune-' + line.tune
        used.set(id, (used.get(id) || 0) + 1)
      }
  const terms = normal(search).trim().split(/\s+/).filter(Boolean)
  const order =
    sort === 'auto'
      ? play.confirmed >= 4 || (play.theme?.trim() && play.conflict?.trim())
        ? 'relevance'
        : 'first'
      : sort
  const score = order === 'relevance' ? ranker(play, field, scene) : null
  const rows = []
  book.forEach((e, i) => {
    if (favourites && !e.star) return
    const cats = subjects(e),
      level = tier(e)
    if (
      subject &&
      (subject.startsWith('tag:')
        ? !e.tags.some((t) => normal(t) === normal(subject.slice(4)))
        : !cats.includes(subject))
    )
      return
    if (terms.length) {
      const all = normal([e.title, e.text, e.place, e.witness, e.source, level, ...cats, ...e.tags].join(' '))
      if (!terms.every((t) => all.includes(t))) return
    }
    counts[level]++
    if (only && level !== only) return
    const row = { e, i, level, cats, uses: used.get(e.id) || 0 }
    row.score = score?.(row) || 0
    rows.push(row)
  })
  const compare = {
    first: (a, b) => Number(b.level === 'special') - Number(a.level === 'special'),
    title: (a, b) => a.e.title.localeCompare(b.e.title, 'en', { sensitivity: 'base', numeric: true }),
    value: (a, b) => tiers.indexOf(b.level) - tiers.indexOf(a.level),
    relevance: (a, b) => b.score - a.score,
    least: (a, b) => a.uses - b.uses,
    star: (a, b) => Number(!!b.e.star) - Number(!!a.e.star),
  }
  if (Object.hasOwn(compare, order)) rows.sort(compare[order])
  return { rows, counts, order }
}
