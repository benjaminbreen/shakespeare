// How people feel about Will, from -100 to 100, and what comes of it: they
// come to hear a play, and a few of them join his company.
//
// It adds up what the town already keeps (the times they have met, favours,
// wrongs, and the deeds of his they have seen or heard of) with `warmth`, which
// is kept here and moves with what passes between them. How far any of it moves
// somebody depends on their nature (nature.js).
import { chance, hash, natureOf } from './nature.js'

const { max, min, round, abs } = Math
const clamp = (x, a = -100, b = 100) => max(a, min(b, x))
const most = 300, seats = 12, places = 6
// How many of his plays somebody hears before they would think of joining.
const heard = 2

// Those whose calling keeps them from a playhouse, or from the stage.
const sober = /parson|preacher|minister|curate|vicar|friar|constable|beadle|watch|alderman|magistrate|bishop/i
const settled = /gentle|merchant|mercer|goldsmith|lady|lawyer|usher|master|captain|apprentice/i

const lines = {
  glad: ['That is kindly said. I thank you.', 'You are the first to say so today.', 'I thank you. I am glad of it.', 'Do you think so? I thank you.'],
  shy: ['Is it so? I thank you.', 'I know not what to say to that.', 'You are kind, sir.'],
  proud: ['So I have been told.', 'I know it. But I thank you.', 'It cost me enough.'],
  wary: ['What would you have of me?', 'I hear that when a man wants something.', 'Well. If you say so.'],
  again: ['You said as much before.', 'You have said so already.', 'So you told me.'],
  sour: ['I want no fair words from you.', 'Keep it for somebody else.', 'After what you did? No.'],
  comes: ['At the Rose? I will come.', 'I have not heard a play this twelvemonth. I will come.', 'I will come, if I can be spared.', 'Tell me when you begin and I will be there.'],
  stays: ['I care not much for plays.', 'I know you not well enough for that.', 'I cannot leave my work for a play.', 'Not I. Ask somebody else.'],
  joins: ['I never stood on a stage. I will try it.', 'I will. Tell me what I must learn.', 'I have thought of it since I heard you play. Yes.'],
  keeps: ['I have a trade, and it feeds me.', 'Before all those people? I could not.', 'I like to hear a play. I would not be in one.'],
  liked: ['I would hear that again.', 'It was the best I have heard this year.', 'I was sorry when it was done.'],
  fair: ['It went well enough.', 'I liked some of it.', 'I liked the end better than the beginning.'],
  poor: ['I could not follow it.', 'It was long.', 'I had thought it would be better.'],
}

// `store` is a section of the save (src/world/save.js), or nothing in tests.
// `day` gives the day of the game, `place` where Will is, `regard` what a person
// makes of the deeds of his they know, and `player` whether they act already.
export function feelings({ store, day = () => 0, place = () => '', regard = () => 0, player = () => false } = {}) {
  const kept = store?.read()
  const people = Object.create(null)
  for (const [key, r] of Object.entries(kept?.people || {})) if (r && Number.isFinite(r.warmth)) people[key] = r
  const natures = new WeakMap()

  // One of the written people (src/suit/) is the same wherever Will meets him.
  const keyOf = (s) => s.own?.key || place() + ':' + s.id + ':' + s.name
  const nature = (s) => {
    if (!natures.has(s)) natures.set(s, s.own?.nature || natureOf({ id: s.id, name: s.name, humour: s.humour, age: s.d?.age }))
    return natures.get(s)
  }
  const blank = () => ({ warmth: 0, praised: -1, times: 0, asked: -1, came: 0 })
  const known = (s) => people[keyOf(s)] || blank()
  const record = (s) => (people[keyOf(s)] ??= blank())
  const pick = (s, kind) => {
    const own = s.own?.says?.[kind]
    if (typeof own === 'string') return own
    const some = own || lines[kind]
    return some[hash(keyOf(s) + kind + day()) % some.length]
  }

  function write() {
    const all = Object.entries(people)
    if (all.length > most) {
      const spare = all.filter(([, r]) => !r.coming && !r.joined).sort((a, b) => abs(a[1].warmth) - abs(b[1].warmth))
      for (const [key] of spare.slice(0, all.length - most)) delete people[key]
    }
    store?.write({ people: { ...people } })
  }

  // What they feel now.
  function toward(s) {
    const n = nature(s), { visits = 0, favour = 0, wrong = 0 } = s.memory || {}
    return round(clamp(
      22 * (n.kind - 0.5) + 8 * (n.lively - 0.5) + known(s).warmth +
      0.8 * min(6, visits) + min(36, 12 * favour) - min(42, 14 * wrong) + clamp(45 * regard(s), -60, 40),
    ))
  }
  const warm = (r, by) => (r.warmth = round(clamp(r.warmth + (by > 0 ? by * (1 - max(0, r.warmth) / 110) : by))))

  // Fair words from Will. They go a long way with some and nowhere with
  // others, and count once a day, each day for less than the last.
  function praise(s) {
    const n = nature(s), r = record(s), now = toward(s), today = day()
    if (r.praised !== today) Object.assign(r, { praised: today, times: 0, days: (r.days || 0) + 1 })
    r.times++
    let how = 'glad'
    if (r.times > 1) {
      how = 'again'
      if (r.times > 2) warm(r, -5 * (1.3 - n.kind))
    } else if (now < -14) {
      how = 'sour'
      warm(r, n.kind < 0.4 ? -2 : 6 * n.kind)
    } else {
      warm(r, (10 + 16 * n.kind + 4 * n.lively - 6 * n.uneasy) / (1 + 0.6 * (r.days - 1)))
      how = n.kind < 0.36 ? 'wary' : n.lively < 0.38 ? 'shy' : s.humour === 'proud' ? 'proud' : 'glad'
    }
    write()
    return { how, says: pick(s, how) }
  }
  // Something done or said that is worth more to him than fair words.
  function please(s, by) {
    warm(record(s), by)
    write()
  }
  // Rudeness, a threat, or mockery.
  function slight(s) {
    const n = nature(s)
    warm(record(s), -(8 + 10 * n.uneasy + 6 * (1 - n.kind)))
    write()
  }

  const grown = (s) => (s.d?.age ?? 30) >= 13
  const trade = (s) => (s.title || '') + ' ' + (s.job || '')
  const coming = () => Object.values(people).filter((r) => r.coming)
  const company = () => Object.values(people).filter((r) => r.joined)
  // The written people have places of their own.
  const full = () => company().filter((r) => r.look).length >= places
  function comes(s) {
    const n = nature(s)
    return grown(s) && toward(s) + 24 * (n.open - 0.5) + 8 * (n.lively - 0.5) >= (sober.test(trade(s)) ? 38 : 14)
  }
  function joins(s) {
    const terms = s.own?.terms
    if (s.own?.key) return !!terms && known(s).came >= terms.heard && toward(s) >= terms.warm
    const n = nature(s), bar = sober.test(trade(s)) ? 40 : settled.test(trade(s)) ? 14 : 0
    return grown(s) && (s.d?.age ?? 30) < 66 && known(s).came >= heard &&
      toward(s) + 60 * (n.open - 0.5) + 40 * (n.lively - 0.5) - 24 * (n.careful - 0.5) >= 66 + bar
  }
  // What Will might say to them next, if anything: 'praise', 'play' or 'company'.
  function next(s) {
    const r = known(s), today = day(), now = toward(s)
    // The written people are asked as soon as they would say yes.
    if (s.own?.key && !r.joined && !player(s) && joins(s)) return 'company'
    if (r.asked !== today && grown(s)) {
      if (!s.own?.key && !r.joined && !player(s) && r.came >= heard && now >= 40 && !full()) return 'company'
      if (!r.coming && !r.joined && !player(s) && now >= 12 && coming().length < seats) return 'play'
    }
    return r.praised !== today ? 'praise' : ''
  }
  const remember = (s, r) => Object.assign(r, { name: s.name, nature: nature(s) })
  function invite(s) {
    const r = record(s), yes = !!r.coming || (comes(s) && coming().length < seats)
    r.asked = day()
    if (yes) Object.assign(remember(s, r), { coming: true })
    write()
    return { yes, says: pick(s, yes ? 'comes' : 'stays') }
  }
  function enlist(s) {
    const r = record(s), yes = !!r.joined || (joins(s) && !player(s) && (s.own?.key || !full()))
    r.asked = day()
    if (yes && !r.joined && s.own?.key) Object.assign(remember(s, r), { joined: s.own.id, coming: false })
    else if (yes && !r.joined) {
      const n = nature(s)
      const rating = round(100 * clamp(0.42 + 0.22 * n.lively + 0.16 * n.open + 0.1 * n.careful, 0.45, 0.9)) / 100
      Object.assign(remember(s, r), {
        joined: 'friend-' + hash(keyOf(s)).toString(36), coming: false, skill: skill(s, n), rating,
        spirit: round(100 * (0.84 + 0.32 * n.lively)) / 100, look: JSON.parse(JSON.stringify(s.d)),
      })
    }
    write()
    return { yes, says: pick(s, yes ? 'joins' : 'keeps') }
  }
  // What each is best at, in the words the company already uses.
  function skill(s, n) {
    if (/ballad|sing|fiddl|music|lute/i.test(trade(s))) return 'Ballads'
    if (n.lively > 0.62 && n.open > 0.55) return 'Leading parts'
    if (s.humour === 'wry') return 'Dry comedy'
    if (s.humour === 'quick') return 'Quick wit'
    if (s.humour === 'merry' && n.lively > 0.5) return 'Physical comedy'
    if (n.careful > 0.58) return 'Courtly verse'
    return n.lively < 0.45 ? 'Asides' : 'Lovers'
  }

  // The play has been done before those who came. `score` is out of 100.
  // Each says what they thought, and thinks better or worse of him for it.
  function played(score) {
    const out = []
    for (const [key, r] of Object.entries(people)) {
      if (!r.coming) continue
      const pleased = (score - 45) / 55 + 0.7 * ((r.nature?.open ?? 0.5) - 0.5)
      const kind = pleased > 0.3 ? 'liked' : pleased > -0.25 ? 'fair' : 'poor'
      warm(r, clamp(8 + 14 * pleased, -6, 20))
      r.came++
      delete r.coming
      out.push({ name: r.name, kind, says: lines[kind][hash(key + kind + r.came) % 3] })
    }
    if (out.length) write()
    return out
  }

  // In a few words, for the panel. Nothing when there is nothing to say. To hear
  // a play is to be asked, and then to be there when Will finishes one at the Rose.
  const count = (n) => ['no', 'one', 'two', 'three', 'four'][n] || String(n)
  function note(s) {
    const r = known(s), now = toward(s)
    if (r.joined || player(s)) return 'One of your company'
    if (r.coming) return 'Will come to your next performance at the Rose'
    return [
      r.came && 'Has heard ' + count(r.came) + ' of your plays',
      now >= 34 ? 'Thinks well of you' : now <= -24 && 'Thinks ill of you',
    ].filter(Boolean).join('. ')
  }
  // What still keeps one of the written people out of the company, in plain
  // words, or nothing when he would say yes.
  function need(s) {
    const terms = s.own?.terms, r = known(s)
    if (!terms || r.joined || player(s) || joins(s)) return ''
    const plays = max(0, terms.heard - r.came), short = toward(s) < terms.warm
    return [
      plays && `Has to hear ${count(plays)} ${r.came ? 'more ' : ''}of your plays first. ` +
        (r.coming ? 'He is coming to your next performance at the Rose.' : 'Ask him to come, and then finish a performance at the Rose.'),
      short && (plays ? 'He must also think better of you.' : 'Has to think better of you first. A kind word helps, once a day, and so does a good performance.'),
    ].filter(Boolean).join(' ')
  }
  // The same for the model.
  function feels(s) {
    const now = toward(s)
    return now >= 55 ? 'Very fond of him.' : now >= 30 ? 'Likes him.' : now >= 12 ? 'Well disposed to him.' : now > -12 ? 'No strong feeling either way.' : now > -35 ? 'Does not much like him.' : 'Dislikes him and wants him gone.'
  }

  return {
    nature, toward, known, praise, please, slight, next, comes, joins, invite, enlist, played, note, need, feels,
    coming: () => coming().map((r) => r.name),
    company: () => company().map((r) => ({ id: r.joined, name: r.name, skill: r.skill, rating: r.rating, spirit: r.spirit, look: r.look })),
  }
}

// Something true and kind to say of somebody, from what can be seen of them.
export function kindness(s, nature, day) {
  const d = s.d || {}, trade = (s.title || '') + ' ' + (s.job || '')
  const say = [
    !['none', 'coif', 'hood', 'kerchief', undefined].includes(d.hat) && 'That hat becomes you.',
    d.collar === 'ruff' && 'That ruff is well set.',
    d.outer === 'cloak' && 'That is a good cloak.',
    d.beard === 'pointed' && 'Your beard is well trimmed.',
    s.loaded && /seller|wife|monger|hawker|pedlar/i.test(trade) && 'You have good wares there.',
    nature.kind > 0.5 && 'You have a kind face.',
    'You look well today.',
    s.own?.key || (s.memory?.visits || 0) > 1 ? 'I am glad to see you.' : 'I am glad to have met you.',
  ].filter(Boolean)
  return say[Math.floor(chance(s.id + '|' + day) * say.length)]
}
