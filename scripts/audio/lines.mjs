// Every line a character can speak aloud, gathered from the game's own data
// and source for the speech generator. Writes scripts/audio/lines.json.
//
//   node scripts/audio/lines.mjs
//
// Tables that load without a page are imported. The rest, and the lines
// written where they are spoken, are read from the source (source.mjs), so a
// changed or added line is picked up with no change here. A new kind of
// speaker or a new way of speaking does need one: tests/world/spoken-lines.mjs
// fails on a speech call that nothing here can read.
import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { source } from './source.mjs'

// The town modules look for localStorage as they load.
process.removeAllListeners('warning')

const game = (file) => import('../../src/' + file)
const [tales, hill, market, bank, common, kindsOf, roll, day, meetings, characters, visitors, recordings] =
  await Promise.all(
    [
      'cheap/tales.js', 'cheap/hill.js', 'cheap/folk.js', 'places/bankside-folk.js', 'places/commons.js',
      'london/folk/kinds.js', 'houses/roll.js', 'houses/day.js', 'writing/encounters.js',
      'writing/life/characters.js', 'writing/life/world-roster.js', 'audio/calls.js',
    ].map(game),
  )

// Past this many readings a template is reported and not written out.
const most = 60
const priority = ['panel', 'street', 'cry', 'whisper', 'reply']
const will = { who: 'Will', sex: 'm', age: 'grown', rank: 'artisan', how: 'reply', pool: false }

export function gather() {
  const entries = new Map(),
    templates = new Map(),
    unread = new Set()

  // ---- The list -------------------------------------------------------------
  const clean = (t) => t.replace(/<[^>]*>/g, '').trim()
  function add(text, meta) {
    text = clean(text)
    if (!/[A-Za-zÀ-ÿ]/.test(text)) return
    const q = {
      who: null, sex: 'any', age: 'grown', rank: 'artisan', lang: 'en', how: 'street', place: 'any', pool: false,
      ...meta, text,
    }
    const key = text + '\n' + q.who
    const old = entries.get(key)
    if (!old) return void entries.set(key, q)
    if (old.sex !== q.sex) old.sex = 'any'
    if (old.age !== q.age) old.age = 'grown'
    if (old.place !== q.place) old.place = 'any'
    if (priority.indexOf(q.how) < priority.indexOf(old.how)) old.how = q.how
    if (q.source < old.source) Object.assign(old, { source: q.source, rank: q.rank })
    old.pool ||= q.pool
  }
  const each = (list, meta) => list.forEach((t) => add(t, meta))

  // A text with {gaps}. `fill` gives the few values a gap can take.
  function line(text, meta, fill = {}) {
    const gaps = [...new Set(text.match(/\{[^{}]*\}/g) || [])]
    if (!gaps.length) return add(text, meta)
    const known = gaps.filter((g) => fill[g.slice(1, -1)])
    const count = known.reduce((n, g) => n * fill[g.slice(1, -1)].length, 1)
    // A bare gap is a line handed on from a table, or one we cannot read.
    if (gaps.length === 1 && gaps[0] === text) return unread.add(meta.source + ' ' + text)
    const complete = known.length === gaps.length && count <= most
    templates.set(meta.source + ' ' + text, { text: clean(text), source: meta.source, count: complete ? count : null })
    if (!complete) return
    let texts = [text]
    for (const g of known) texts = texts.flatMap((t) => fill[g.slice(1, -1)].map((v) => t.split(g).join(v)))
    each(texts, meta)
  }

  // ---- Who speaks -----------------------------------------------------------
  const ages = (n) => (n < 14 ? 'child' : n < 25 ? 'young' : n >= 55 ? 'old' : 'grown')
  const ranks = {
    poor: 'poor', servant: 'poor', vagrant: 'poor', apprentice: 'artisan', artisan: 'artisan',
    citizen: 'citizen', merchant: 'citizen', clergy: 'citizen', gentry: 'gentle',
  }
  const person = (name, d) => ({
    who: name,
    sex: d.female ? 'f' : 'm',
    age: d.age ? ages(d.age) : 'grown',
    rank: ranks[d.rank] || 'artisan',
  })
  const female = new Set(common.names.female)
  const byForename = (name) => ({ who: name, sex: female.has(name.split(' ')[0]) ? 'f' : 'm' })
  // Several people who may each say a line: what they share, and no name.
  function anyOf(list) {
    const one = (key, other) => (list.every((p) => p[key] === list[0][key]) ? list[0][key] : other)
    if (list.length === 1) return list[0]
    return { who: null, sex: one('sex', 'any'), age: one('age', 'grown'), rank: one('rank', 'artisan') }
  }

  // ---- Speech written in the code -------------------------------------------
  // Each reading of argument `at` of every call to `callee`, with the tests
  // that hold there.
  function spoken(src, callee, at, use) {
    for (const call of src.calls(callee)) {
      // `free(line)` is speech, `here.free(x, z)` is not.
      if (callee === 'free' && call.callee.type !== 'Identifier') continue
      const arg = call.arguments[at]
      if (!arg) continue
      const here = src.around(call)
      for (const q of src.strings(arg)) {
        const c = src.meet(q.c, here)
        if (c) use(q.t, c, call)
      }
    }
  }
  // The words between the quote marks in a panel body or a line of narration.
  const quoted = (t) => [...t.matchAll(/“([^“”]+)”/g)].map((m) => m[1])
  // What Will says is written on the button that says it: a question, or in
  // `errands` any full sentence that is not an instruction to the player.
  function buttons(src, meta, sentences) {
    for (const n of src.all) {
      if (n.type !== 'ArrayExpression' || n.elements.length !== 2) continue
      const [label, act] = n.elements
      if (label?.type !== 'Literal' || !/Function|Identifier/.test(act?.type)) continue
      // Buttons that open a note or name a thing to do are not speech.
      if (/evidence\(|record\(/.test(src.text(act))) continue
      const t = label.value
      if (typeof t !== 'string') continue
      if (t.endsWith('?') || (sentences && t.endsWith('.') && !/^(Ask|Take|Give|Keep|Return|Hand|Report|Name) /.test(t)))
        add(t, { ...will, ...meta, source: src.file + ' buttons' })
    }
  }

  // ---- The City's market, the hill and the visitors -------------------------
  const cast = Object.fromEntries(market.roster(1593, undefined, {}).map((s) => [s.name, person(s.name, s.profile)]))
  const tongue = {}
  for (const [, , members] of visitors.visitorHomes)
    for (const [name, , , , languages] of members)
      tongue[name] = { Italian: 'it', French: 'fr', Spanish: 'es', Latin: 'la', Dutch: 'nl' }[languages?.split(' ')[0]]
  // A visitor's line with no everyday English word in it is in their own tongue.
  const english = /\b(the|a|and|you|your|for|sir|his|I|my|of|to|me|come)\b/i
  const lang = (name, t) => (tongue[name] && !english.test(t) ? tongue[name] : 'en')
  const foreigner = (a, b) => (tongue[a] ? a : b)

  for (const [name, [, first, reply, back]] of Object.entries(tales.chat)) {
    const file = hill.hillNames.has(name) ? 'cheap/hill.js hillChat' : name in visitors.visitorChat
      ? 'writing/life/world-roster.js visitorChat' : 'cheap/tales.js chat'
    const meta = { ...cast[name], how: 'panel', place: 'city', source: file }
    const say = (t) => add(t, { ...meta, lang: name in visitors.visitorChat ? lang(name, t) : 'en' })
    say(first)
    say(back)
    add(reply, { ...will, place: 'city', source: file })
  }
  function pairs(list, people, place, file, foreign = () => 'en') {
    for (const [a, b, , ...texts] of list)
      texts.forEach((t, i) => {
        const name = i % 2 ? b : a
        add(t, { ...people[name], how: 'street', place, source: file, lang: foreign(a, b, t) })
      })
  }
  const isVisitor = new Set(visitors.visitorPairs.map((p) => p[3]))
  pairs(tales.pairs.filter((p) => !isVisitor.has(p[3])), cast, 'city', 'cheap/tales.js pairs')
  pairs(visitors.visitorPairs, cast, 'city', 'writing/life/world-roster.js visitorPairs', (a, b, t) =>
    lang(foreigner(a, b), t),
  )
  pairs(hill.hillPairs, cast, 'city', 'cheap/hill.js hillPairs')
  for (const [table, file] of [[tales.calls, 'cheap/tales.js calls'], [hill.hillCalls, 'cheap/hill.js hillCalls']])
    for (const [name, list] of Object.entries(table))
      each(list, { ...cast[name], how: 'cry', place: 'city', source: file })
  const friends = [...new Set(Object.values(market.roster(1593, undefined, {})).map((s) => s.friend).filter(Boolean))]
  each(tales.relay, { how: 'street', place: 'city', source: 'cheap/tales.js relay', pool: true })
  each(Object.values(tales.answer), { how: 'street', place: 'city', source: 'cheap/tales.js answer', pool: true })

  // Speech calls in the source, with `s.name` tests naming the speaker.
  {
    const src = source('cheap/story.js')
    const hats = Object.keys(src.value('hats'))
    for (const call of src.calls('speak')) {
      const here = src.around(call)
      for (const speaker of src.strings(call.arguments[0]))
        for (const q of src.strings(call.arguments[1])) {
          const c = src.meet(q.c, speaker.c)
          if (!c || !src.meet(c, here)) continue
          const name = speaker.t.replace(/[{}]/g, '')
          line(q.t, { ...cast[name], how: call.arguments[3]?.value === 'call' ? 'cry' : 'street', place: 'city', source: src.file + ' speak' })
        }
    }
    spoken(src, 'pair', 2, (t) => line(t, { how: 'street', place: 'city', source: src.file + ' pair', pool: true }))
    for (const q of src.returns('seek'))
      line(q.t, { how: 'panel', place: 'city', source: src.file + ' seek', pool: true }, {
        'score.hat': Object.values(src.value('hats')),
      })

    const street = source('cheap/street.js')
    const known = { 'leaf.peter': ['Peter'], 'score.thief': hats }
    spoken(street, 'speak', 1, (t, c) => {
      const names = c['s.name']?.in || c.s?.in?.flatMap((v) => known[v] || [])
      const meta = names?.length ? anyOf(names.map((n) => cast[n])) : { pool: true }
      line(t, { ...meta, how: 'panel', place: 'city', source: street.file + ' speak' }, { 's.friend': friends })
    })
    buttons(street, { place: 'city' })
  }

  // ---- The town engine's own lines ------------------------------------------
  {
    const src = source('town/population.js')
    spoken(src, 'speak', 1, (t) => line(t, { how: 'street', source: src.file + ' dripping', pool: true }))
  }
  // Greetings, knocks and cries that a place's `voice` object holds.
  function voices(file, place, friends) {
    const src = source(file)
    const voice = src.value('voice')
    const base = { place, source: file + ' voice', pool: true }
    for (const key of ['known', 'bump'])
      for (const q of src.returns(voice[key])) line(q.t, { ...base, how: 'street' })
    for (const q of src.returns(voice.met))
      line(q.t, { ...base, how: 'street' }, friends ? { 'friend.name': friends } : {})
    each(Object.values(voice.stir || {}), { ...base, how: 'cry' })
  }
  voices('places/commons.js', 'any', Object.values(common.names).flat())

  voices('cheap/clock.js', 'city', friends)

  // ---- Bankside -------------------------------------------------------------
  {
    const words = source('places/bankside.js').value('words')
    const { cast: people, streets } = bank.bankFolk(words)
    const who = Object.fromEntries(people.map((s) => [s.name, person(s.name, s.profile)]))
    for (const s of people) {
      const table = words[s.line] ? 'places/bankside.js words' : 'places/bankside-folk.js borough'
      const [, , first, reply, back] = words[s.line] || bank.borough[s.line]
      each([first, back], { ...who[s.name], how: 'panel', place: 'bank', source: table })
      add(reply, { ...will, place: 'bank', source: table })
    }
    pairs(streets.pairs, who, 'bank', 'places/bankside-folk.js pairs')
    for (const [name, list] of Object.entries(streets.calls))
      each(list, { ...who[name], how: 'cry', place: 'bank', source: 'places/bankside-folk.js calls' })
    voices('places/bankside-folk.js', 'bank', [...new Set(people.map((s) => s.friend).filter(Boolean))])
  }

  // ---- Towns and country ----------------------------------------------------
  for (const [setting, place] of [['country', 'country'], ['town', 'any']]) {
    const book = common.commons(setting)
    const meta = { place, pool: true, source: 'places/commons.js ' }
    for (const [first, reply, back] of book.talk) {
      each([first, back], { ...meta, how: 'panel', source: meta.source + 'talk' })
      add(reply, { ...will, place, source: meta.source + 'talk' })
    }
    each(book.meet.flat(), { ...meta, how: 'street', source: meta.source + 'meet' })
    for (const [job, list] of Object.entries(book.cries))
      each(list, { ...meta, how: 'cry', sex: job === 'sweep' || job === 'apple' || job === 'bread' ? 'f' : 'any', source: meta.source + 'cries' })
  }
  {
    const src = source('places/place.js')
    for (const n of src.all) {
      if (n.type !== 'LogicalExpression' || src.text(n.left) !== 'person.words') continue
      const [first, reply, back] = src.literal(n.right)
      each([first, back], { how: 'panel', source: src.file + ' talk', pool: true })
      add(reply, { ...will, source: src.file + ' talk' })
    }
  }

  // ---- The surveyed streets -------------------------------------------------
  const { kinds, shops, stalls } = kindsOf
  const roles = [...Object.values(kinds), ...Object.values(stalls)].map((k) => ({
    sex: k.kind === 'woman' || k.woman ? 'f' : 'm',
    rank: ranks[k.rank] || 'artisan',
    age: /^(Boy|Girl|Errand boy)$/.test(k.title) ? 'child' : 'grown',
    talk: k.talk,
    cry: k.cry,
  }))
  // A shop's cry is its apprentice's.
  for (const s of Object.values(shops)) roles.push({ sex: 'm', rank: 'artisan', age: 'young', cry: s.cry })
  function those(key, value) {
    const list = roles.filter((r) => r[key] === value)
    if (!list.length) return {}
    const one = (field, other) => (list.every((r) => r[field] === list[0][field]) ? list[0][field] : other)
    return { sex: one('sex', 'any'), age: one('age', 'grown'), rank: one('rank', 'artisan') }
  }
  {
    const book = common.street
    const meta = (part, how, more) => ({ how, pool: true, source: 'places/commons.js street.' + part, ...more })
    for (const [key, list] of Object.entries(book.cries)) each(list, meta('cries', 'cry', those('cry', key)))
    for (const [key, list] of Object.entries(book.talk)) each(list, meta('talk', 'panel', those('talk', key)))
    for (const [key, list] of Object.entries(book.country)) each(list, meta('country', 'panel', those('talk', key)))
    for (const list of Object.values(book.known)) each(list, meta('known', 'panel'))
    const rank = { low: 'poor', mid: 'citizen', high: 'gentle' }
    for (const [key, list] of Object.entries(book.bump))
      each(list, meta('bump', 'street', { rank: rank[key] || 'artisan' }))
    for (const t of Object.values(book.met).flat()) line(t + '{name}!', meta('met', 'street'))
    each(book.meet.flat(), meta('meet', 'street'))
    each(book.countryMeet.flat(), meta('countryMeet', 'street'))
    each(Object.values(book.gossip).flat(2), meta('gossip', 'street'))
    const calm = ['haggle', 'ask', 'sold', 'pitch', 'quarrel', 'help', 'yield', 'drop', 'caught', 'grab', 'laugh']
    for (const [key, list] of Object.entries(book.shout))
      each(list.flat(), meta('shout', calm.includes(key) ? 'street' : 'cry'))
  }
  for (const [file, callee] of [['london/townsfolk.js', 'speak'], ['london/folk/rules.js', 'say']]) {
    const src = source(file)
    spoken(src, callee, 1, (t) => line(t, { how: 'street', source: file + ' ' + callee, pool: true }))
  }

  // ---- Travellers on the roads ----------------------------------------------
  {
    const src = source('town/journeys.js')
    const rounds = src.value('rounds')
    // The men of the debt suit take the same roads, and so do the other players
    // and the writers of 1593 (src/suit/).
    for (const [file, ...lists] of [['men', 'men', 'creditors'], ['players', 'players'], ['writers', 'writers']]) {
      const suit = source('suit/' + file + '.js')
      for (const { name, says } of lists.flatMap((list) => suit.value(list))) {
        if (!says) continue
        const { know, more, ...said } = says
        each(Object.values(said).flat(), { who: name, sex: 'm', how: 'panel', source: suit.file + ' says' })
      }
    }
    for (const row of rounds) {
      const meta = { who: row.name, sex: row.kind === 'woman' ? 'f' : 'm', how: 'panel', source: src.file + ' rounds' }
      each(row.lines, meta)
      // What Will is greeted with after a knock, or on coming again.
      spoken(src, 'speak', 1, (t) => line(t, meta, { 's.journey.lines[s.stage]': row.lines }))
    }
  }

  // ---- Trouble in the street ------------------------------------------------
  const officer = { sex: 'm', rank: 'citizen' }
  {
    const trouble = source('game/trouble.js')
    const prisons = Object.values(trouble.value('prisons')).map((p) => p.short || p.name)
    const jail = trouble.all.find((n) => n.type === 'LogicalExpression' && trouble.text(n).startsWith('prisons['))
    const fill = {
      'now.kind': ['constable', 'watch'],
      'now.title': ['constable', 'watchman'],
    }
    // Where he will be shut up depends on the place, with the cage elsewhere.
    for (const q of trouble.strings(jail)) if (q.t[0] === '{') fill[q.t.slice(1, -1)] = [...new Set(prisons)]
    const meta = (part, more) => ({ source: trouble.file + ' ' + part, pool: true, ...more })
    spoken(trouble, 'speak', 1, (t) => line(t, meta('speak', { how: 'street' }), fill))
    spoken(trouble, 'converse', 1, (t) => line(t, meta('converse', { how: 'panel' }), fill))
    spoken(trouble, 'free', 0, (t) => line(t, meta('held', { how: 'panel', ...officer }), fill))
    spoken(trouble, 'display', 3, (t) =>
      quoted(t).forEach((q) => line(q, meta('held', { how: 'panel', sex: 'm' }), fill)),
    )

    const search = source('town/search.js')
    const hunted = { 'hunt.kind': ['constable', 'watch'] }
    spoken(search, 'speak', 1, (t, c, call) =>
      line(t, {
        how: /'(point|call)'/.test(search.text(call)) ? 'cry' : 'street',
        source: search.file + ' speak',
        pool: true,
        ...(search.text(call.arguments[0]) === 's' ? officer : {}),
      }, hunted),
    )

    const drops = source('town/drops.js')
    spoken(drops, 'say', 1, (t) => line(t, { how: 'street', source: drops.file + ' say', pool: true }))
    const props = source('play/props.js')
    spoken(props, 'speak', 1, (t) => line(t, { how: 'street', source: props.file + ' speak', pool: true }))

    // News passed from neighbour to neighbour names a thing and a street.
    const deeds = source('town/deeds.js', ['inStreet'])
    for (const q of deeds.returns('told'))
      line(q.t, { how: 'street', source: deeds.file + ' told', pool: true }, { 'sex(d)': ['man', 'woman'] })
  }

  // ---- Crosby Place and Windsor ---------------------------------------------
  const houseOf = (c) => (c.windsor?.in ? 'windsor' : c.windsor?.not ? 'crosby' : 'any')
  {
    // Each role of the household, by house: {porter: {windsor: {...}}}.
    const src = source('houses/staff.js')
    const staff = {}
    for (const call of src.calls('add')) {
      const [role, name, , kind] = call.arguments
      if (role?.type !== 'Literal') continue
      for (const q of src.strings(name)) {
        const c = src.meet(q.c, src.around(call))
        if (!c) continue
        const house = houseOf(c)
        for (const h of house === 'any' ? ['windsor', 'crosby'] : [house])
          (staff[role.value === 'relief' ? 'porter' : role.value] ??= {})[h] = {
            // A description is not a name.
            who: /^(A|The) /.test(q.t) ? null : q.t,
            sex: src.text(kind).includes('woman') ? 'f' : 'm',
            rank: ['man', 'guest'].includes(role.value) ? 'gentle' : 'poor',
          }
      }
    }
    const at = (role, house) => {
      const list = house === 'any' ? Object.values(staff[role] || {}) : [staff[role]?.[house]].filter(Boolean)
      if (!list.length) return { who: null }
      return anyOf(list.filter((p, i) => list.findIndex((o) => o.who === p.who) === i))
    }

    const errands = source('houses/errands.js')
    const roleOf = (call) => {
      for (let n = call; n; n = errands.parents.get(n))
        if (n.type === 'CallExpression' && n.callee.name === 'speak') return n.arguments[1].value
    }
    spoken(errands, 'speak', 2, (t, c, call) => {
      const house = houseOf(c)
      line(t, { ...at(roleOf(call), house), how: 'panel', place: house, source: errands.file + ' speak' })
    })
    // Narration that quotes someone, after a choice.
    spoken(errands, 'finish', 0, (t, c, call) => {
      const house = houseOf(c),
        role = roleOf(call)
      for (const q of quoted(t))
        line(q, { ...(role ? at(role, house) : {}), how: 'panel', place: house, source: errands.file + ' finish' })
    })
    buttons(errands, {}, true)

    const home = source('houses/household.js')
    const overheard = { seal: 'crosby', work: 'crosby', answer: 'windsor', bed: 'windsor', court: 'windsor' }
    for (const [key, list] of Object.entries(home.value('words')))
      each(list, { sex: 'm', how: 'whisper', place: overheard[key] || 'any', source: home.file + ' words', pool: true })
    for (const [src, callees] of [[home, ['clue', 'say']], [source('houses/court.js'), ['clue', 'say']]])
      for (const callee of callees)
        spoken(src, callee, 0, (t) =>
          quoted(t)
            .filter((q) => !q.includes('{'))
            .forEach((q) => add(q, { how: 'street', source: src.file + ' ' + callee })),
        )

    const watched = source('houses/observe.js')
    spoken(watched, 'display', 3, (t) =>
      quoted(t).forEach((q) => add(q, { sex: 'm', how: 'panel', place: 'windsor', source: watched.file + ' display' })),
    )
  }
  const court = {
    queen: { who: 'Elizabeth I', sex: 'f', age: 'old', rank: 'court' },
    essex: { who: 'Earl of Essex', sex: 'm', age: 'grown', rank: 'court' },
  }
  for (const [role, t] of day.audience)
    add(t, { ...court[role], how: 'whisper', place: 'windsor', source: 'houses/day.js audience' })

  // The sixteen of the household roll, and the day's visitors.
  const replies = []
  {
    const rank = { guard: 'artisan', lady: 'gentle', courtier: 'gentle' }
    for (const p of Object.values(roll.authored)) {
      const who = {
        who: p.name,
        sex: p.role === 'maid' || p.role === 'lady' ? 'f' : 'm',
        age: ages(p.details.age),
        rank: rank[p.role] || 'poor',
      }
      const meta = { ...who, how: 'panel', place: 'windsor', source: 'houses/roll.js authored' }
      each([p.line, p.reply], meta)
      replies.push(p.reply)
    }
    const src = source('houses/roll.js')
    const table = src.all.find((n) => n.type === 'VariableDeclarator' && src.text(n.id) === '[trade, line]')
    const meta = { how: 'panel', place: 'windsor', source: src.file + ' visitors', pool: true }
    for (const [key, [, t]] of Object.entries(src.literal(table.init.object)))
      add(t, { ...meta, sex: key === 'lady' || key === 'maid' ? 'f' : 'm', rank: rank[key] || 'poor' })
    for (const n of src.all)
      if (n.type === 'Property' && n.key.name === 'reply' && n.value.type === 'Literal') {
        add(n.value.value, meta)
        replies.push(n.value.value)
      }
  }
  {
    const src = source('houses/commissions.js')
    const passwords = src.value('passwords')
    const column = (i) => passwords.map((p) => p[i])
    const fill = { 'password[0]': column(0), 'password[1]': column(1), 'target.reply': replies, 'source.reply': replies }
    const meta = { how: 'panel', place: 'windsor', source: src.file + ' speak', pool: true }
    spoken(src, 'speak', 0, (t) => line(t, meta, fill))
    spoken(src, 'finish', 1, (t) => line(t, meta, fill))
    each([...column(1), ...column(2)], { ...will, place: 'windsor', source: src.file + ' passwords' })
    buttons(src, { place: 'windsor' }, true)
  }

  // ---- St Helen's -----------------------------------------------------------
  {
    const src = source('helens/home.js')
    // The figure standing in the close says whether it is a woman.
    const figures = {}
    for (const call of source('helens/close.js').calls('person')) {
      const [kind, , , , story] = call.arguments
      if (story) figures[story.value] = kind.value
    }
    for (const [key, [name, , t]] of Object.entries(src.value('voices')))
      add(t, {
        who: name,
        sex: figures[key] === 'woman' ? 'f' : 'm',
        how: 'panel',
        place: 'helen',
        source: src.file + ' voices',
      })
  }

  // ---- The Greyhound, the Paul's Head and the loose sheet -------------------
  {
    const src = source('west/two-cups.js')
    const company = source('west/company.js').value('addresses')
    const people = Object.fromEntries(
      Object.values(company).flatMap((house) =>
        Object.entries(house).map(([role, p]) => [
          role,
          {
            who: p.name,
            sex: p.dress === 'maid' ? 'f' : 'm',
            age: ages(p.options.age),
            rank: p.dress === 'courtier' ? 'gentle' : 'poor',
          },
        ]),
      ),
    )
    const meta = (role, part) => ({ ...people[role], how: 'panel', place: 'city', source: src.file + ' ' + part })
    spoken(src, 'talk', 1, (t, c, call) => line(t, meta(call.arguments[0].value, 'talk')))
    spoken(src, 'show', 1, (t, c, call) => {
      const role = call.arguments[5]?.value
      // A speaker's words come before any note on the evidence.
      if (role) return line(t.split('<br>')[0], meta(role, 'show'))
      // Judith and the drawer are quoted in the narration.
      for (const q of quoted(t))
        if (q.endsWith('?')) line(q, meta(q.startsWith('Paid') ? 'drawer' : 'packer', 'show'))
    })
    buttons(src, { place: 'city' })

    const sheet = source('west/sheet.js')
    spoken(sheet, 'speak', 1, (t) => line(t, { ...cast.Peter, how: 'panel', place: 'city', source: sheet.file + ' speak' }))
  }

  // ---- Overheard ------------------------------------------------------------
  {
    const aside = source('play/aside.js')
    for (const list of Object.values(aside.value('exchanges')))
      each(list.flat(), { how: 'whisper', source: aside.file + ' exchanges', pool: true })
    const heist = source('play/heist.js')
    const ned = { ...cast.Ned, how: 'whisper', place: 'city', source: heist.file }
    for (const n of heist.all)
      if (n.type === 'Literal' && typeof n.value === 'string') each(quoted(n.value), ned)
  }

  // ---- Visits: the language teachers, the players and the rope seller -------
  for (const p of characters.people) {
    // The data gives a sex only in the narration about them.
    const told = [p.date, ...(characters.exchanges[p.id] || []).map((q) => q.scene)].join(' ')
    const pronoun = told.match(/\b(She|He)\b/)?.[1]
    const age = Number(p.trade.split(', ')[1])
    const who = {
      who: p.name,
      sex: pronoun ? (pronoun === 'She' ? 'f' : 'm') : byForename(p.name).sex,
      age: age ? ages(age) : 'grown',
    }
    const meta = { ...who, how: 'panel', place: 'city', source: 'writing/life/characters.js people' }
    for (const l of p.lines) add(l[1], { ...meta, lang: p.lang || 'en' })
    each(quoted(p.date || ''), { ...meta, source: 'writing/life/characters.js date' })
    for (const q of characters.exchanges[p.id] || [])
      for (const [reply] of q.replies)
        add(reply, { ...will, place: 'city', source: 'writing/life/characters.js exchanges' })
  }

  const lines = [...entries.values()]
    .map(({ text, who, sex, age, rank, lang, how, place, source, pool }) => ({
      text, who, sex, age, rank, lang, how, place, source, pool,
    }))
    .sort((a, b) => order(a.source, b.source) || order(a.who || '', b.who || '') || order(a.text, b.text))
  return { lines, templates: [...templates.values()], unread: [...unread].sort() }
}
const order = (a, b) => (a < b ? -1 : a > b ? 1 : 0)

export const recorded = (text) => Object.hasOwn(recordings.calls, text)

function summary({ lines, templates, unread }) {
  const words = (list) => list.reduce((n, q) => n + q.text.split(/\s+/).length, 0)
  for (const key of ['how', 'place']) {
    console.log('\n' + key.padEnd(10) + 'lines  words  recorded')
    const rows = [...new Set(lines.map((q) => q[key]))].sort()
    for (const name of [...rows, null]) {
      const list = name ? lines.filter((q) => q[key] === name) : lines
      const cells = [list.length, words(list), list.filter((q) => recorded(q.text)).length]
      console.log((name || 'all').padEnd(10) + cells.map((n, i) => String(n).padStart([5, 7, 10][i])).join(''))
    }
  }
  console.log('\nTemplates (count: readings written out, - for too many or not known)')
  for (const t of templates) console.log(String(t.count ?? '-').padStart(4), t.source, '|', t.text)
  console.log('\nLines handed on from a table, or not read:', unread.length)
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const found = gather()
  const json = '[\n' + found.lines.map((q) => JSON.stringify(q)).join(',\n') + '\n]\n'
  writeFileSync(new URL('lines.json', import.meta.url), json)
  summary(found)
  if (process.argv.includes('--unread')) console.log(found.unread.join('\n'))
}
