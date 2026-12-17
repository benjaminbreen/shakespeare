import { gain, level } from './life/trade.js'
import { people, gifts, secretLines, introductions, exchanges } from './life/characters.js'

const lineKey = (id, i) => 'visit-' + id + '-' + i

export function meeting(state, id) {
  const who = people.find((p) => p.id === id)
  if (!who) return null
  const visit = (state.visits[id] ??= { talks: 0, skill: 0, kept: [] })
  if (who.language) visit.skill = level(state, who.language)
  // A full translation counted as a separate find in early saves.
  const end = who.lines.length - 1
  if (
    who.lang &&
    visit.skill === 3 &&
    !visit.kept.includes(end) &&
    state.book.some((e) => e.id === 'translation-' + id)
  )
    visit.kept.push(end)
  return { who, visit, gift: gifts[id] }
}

export function gloss(who, skill, i) {
  if (!who.lang || !skill) return ''
  return who.lines[i][skill === 3 || (skill === 2 && i === 0) ? 4 : skill + 1]
}

function wording(who, skill, i) {
  const reading = gloss(who, skill, i)
  return who.lines[i][1] + (reading ? ' [' + reading + ']' : '')
}

// Both reading and conversation improve *old* entries without replacing their origin.
export function refreshLanguage({ state, id, place, collect }) {
  const language = meeting(state, id)?.who.language
  if (!language) return
  for (const speaker of people) {
    if (speaker.language !== language || !state.visits[speaker.id]) continue
    refreshWords(state, speaker.id, speaker.id === id ? place : undefined, collect)
  }
}
function refreshWords(state, id, place, collect) {
  const { who, visit } = meeting(state, id)
  const { skill } = visit
  visit.reading = skill === 3 ? 2 : skill ? 1 : 0
  for (const i of who.lines.keys()) {
    const saved = state.book.find((e) => e.id === lineKey(id, i))
    if (saved) saved.text = wording(who, skill, i)
  }
  if (skill !== 3) return
  const i = who.lines.length - 1
  const earlier = state.book.find((e) => e.id === lineKey(id, i))
  if (earlier) {
    earlier.rarity = 'rare'
    return
  }
  if (!visit.kept.includes(i)) visit.kept.push(i)
  if (state.book.some((e) => e.id === 'translation-' + id)) return
  collect(
    {
      id: 'translation-' + id,
      title: who.label + ' · ' + who.lines[i][0],
      place: place || who.place,
      witness: who.name,
      source: 'Invented dialogue · a newly understood line',
      tags: [who.label, who.name],
      text: wording(who, skill, i),
      kind: 'voice',
      rarity: 'rare',
    },
    'quiet',
  )
}

function keepLine({ state, id, collect, place }, i, overheard = false) {
  const m = meeting(state, id)
  if (!m || !Number.isInteger(i) || i < 0 || i > m.visit.talks) return false
  const { who, visit } = m
  if (!who.lines[i] || visit.kept.includes(i) || state.book.some((e) => e.id === lineKey(id, i))) return false
  const secret = overheard || secretLines[id] === i
  visit.kept.push(i)
  collect(
    {
      id: lineKey(id, i),
      title: who.lines[i][0],
      text: wording(who, visit.skill, i),
      kind: 'voice',
      rarity: secret ? 'rare' : 'common',
      place: place || who.place,
      witness: who.name,
      tags: [who.name, who.label, ...(secret ? ['secret'] : [])],
      source:
        (overheard ? 'Overheard in the street · ' : '') +
        'Imagined conversation with ' +
        who.name +
        ' · Original game dialogue',
    },
    'quiet',
  )
  return true
}

export function overhear(context) {
  return keepLine(context, 0, true)
}

// Return the cost to the caller. The caller advances the clock exactly once,
// after recording all results in case exhaustion takes Will into a new day.
export function actOnVisit(context, action, index) {
  const { state, id, collect, record, chime } = context
  const m = meeting(state, id)
  if (!m) return
  const { who, visit, gift } = m
  const { lang, name, label } = who
  const place = context.place || who.place
  const result = (minutes = 0, message = '') => ({ minutes, message })
  if (action === 'keep') return keepLine(context, index) ? result() : null
  if (action === 'packet' && gift && visit.skill >= gift.required && !visit.packet) {
    visit.packet = true
    if (state.life?.bag) state.life.bag[gift.id] = 1
    const { title, source, packet, tags } = gift
    collect(
      {
        id: gift.id,
        title,
        kind: 'packet',
        rarity: 'special',
        place,
        witness: name,
        packet: { ...packet },
        text: packet.conflict,
        tags: [...tags],
        source,
      },
      'quiet',
    )
    return result()
  }
  const talk = action === 'talk'
  if ((talk && visit.talks < 3) || (action === 'study' && lang && visit.skill < 3)) {
    let msg = ''
    if (talk) {
      record?.('spoke with ' + name + ' at ' + place)
      visit.talks++
      if (visit.talks === 1 && introductions[id]) {
        collect(
          {
            id: 'person-' + id,
            title: name,
            kind: 'person',
            tags: [name, label],
            place,
            source: 'Imagined meeting with a historical person',
            text: introductions[id],
          },
          'quiet',
        )
      }
    } else record?.('studied ' + label + ' with ' + name)
    if (lang && visit.skill < 3) {
      gain(state, who.language)
      refreshLanguage(context)
      msg = label + ' · ' + visit.skill + '/3'
    }
    if (talk && visit.talks === 2 && (lang || id === 'burbage') && !state.friends.includes(id)) {
      state.friends.push(id)
      record?.('won ' + name + '’s friendship')
      chime?.('rare')
      msg = '✦ ' + name + ' is now a friend.'
    }
    if (talk && visit.talks === 2 && id === 'kyd' && !state.unlocked.includes('Revenge tragedy')) {
      state.unlocked.push('Revenge tragedy')
      record?.('learnt the form of revenge tragedy from Thomas Kyd')
      chime?.('rare')
      msg = '✦ Kyd taught you revenge tragedy.'
    }
    return result(talk ? 10 : 15, msg)
  }
  if (visit.talks < 2) return
  if (action === 'date' && who.date && !visit.date) {
    record?.('spent time alone with ' + name)
    visit.date = true
    gain(state, 'wooing')
    state.intoxication = Math.min(100, state.intoxication + 25)
    return result(10, 'A turn by the river with ' + name + '.')
  }
  if (action === 'cannabis' && id === 'joan' && !visit.cannabis) {
    record?.('accepted Joan’s rare gift')
    visit.cannabis = true
    state.intoxication = Math.min(100, state.intoxication + 40)
    return result(10, 'You accepted Joan’s offer.')
  }
}

// The answer that carries the exchange forward has no correction. Misreadings
// reveal something about the speaker. You can try another without losing time.
export function exchange(state, id) {
  const m = meeting(state, id)
  if (!m || !Object.hasOwn(exchanges, id)) return
  const { talks } = m.visit
  const question = exchanges[id][talks]
  const heard = state.book.some((e) => e.id === lineKey(id, 0) && e.tags.includes('secret'))
  return { ...m, question, hint: (heard && question?.secret) || question?.scene }
}

export function answer(context, beat, number) {
  const current = exchange(context.state, context.id)
  if (!current || current.visit.talks !== beat || !Number.isInteger(number)) return
  const choice = current.question?.replies[number]
  if (!choice) return
  if (choice[1]) return { hint: choice[1] }
  return actOnVisit(context, 'talk')
}

const style = `
.wl-visits { container-type:inline-size; color:var(--ink); font-family:var(--serif); line-height:1.35; max-width:48rem; margin:auto; }
.wl-visits * { box-sizing:border-box }
.wl-visits button { min-height:40px; color:var(--ink); padding:.45rem .72rem; border:1px solid var(--rule);
 background:transparent; border-radius:4px; font:inherit; cursor:pointer; line-height:1.14 }
.wl-visits button:focus-visible { outline:2px solid var(--gold); outline-offset:2px }
.wl-visits button:hover:not(:disabled),.wl-visits button[aria-pressed=true] {
 color:var(--gold); border-color:var(--gold); background:color-mix(in srgb,var(--gold) 9%,transparent) }
.wl-visits button:disabled { color:var(--muted); border-color:transparent; cursor:default }
.wl-visits button strong { display:block; font-weight:normal }
.wl-visits .v-people { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:.4rem }
.wl-visits .v-people button { text-align:left; padding:.55rem .72rem }
.wl-visits .v-people small,.wl-visits .v-label { font:600 .69rem/1.4 system-ui; text-transform:uppercase; letter-spacing:.1em; color:var(--gold) }
.wl-visits p { margin:.5rem 0 }
.wl-visits .v-note,.wl-visits small { color:var(--muted); font-size:.9rem }
.wl-visits .v-scene { background:var(--panel); padding:.85rem; margin-top:.85rem; border-block:1px solid var(--rule) }
.wl-visits .v-row { display:flex; justify-content:space-between; flex-wrap:wrap; gap:.5rem; align-items:center }
.wl-visits .v-tools { display:flex; flex-wrap:wrap; gap:.4rem; align-items:center }
.wl-visits .v-tools button[data-action=talk],.wl-visits button[data-action=packet] { color:var(--gold); border-color:var(--gold) }
.wl-visits .v-line { padding:.65rem 0; display:grid; grid-template-columns:minmax(0,1fr) auto; gap:.75rem; align-items:center; border-top:1px solid var(--rule) }
.wl-visits .v-line p { margin:0; font-size:1.15rem; overflow-wrap:anywhere }
.wl-visits .v-line small { display:block; margin-top:.22rem; font-style:italic }
.wl-visits .v-line button { font-size:.95rem }
.wl-visits .v-aside { margin-top:.85rem; padding:.1rem 0 .1rem .8rem; border-left:2px solid var(--gold) }
.wl-visits .v-scene h3 { color:var(--gold); font-size:1.45rem; margin:0; font-weight:normal }
.wl-visits .v-dots { color:var(--gold); font-size:.82rem; letter-spacing:.13em }
.wl-visits .v-reading { margin:.75rem 0 .35rem }
.wl-visits .v-reading button { border:0; font-size:.94rem; padding:.43rem .52rem }
@container (max-width:490px) {
 .wl-visits .v-people { grid-template-columns:repeat(2,minmax(0,1fr)) }
 .wl-visits .v-people button { padding:.4rem .55rem }
 .wl-visits button { min-height:44px }
 .wl-visits .v-scene { padding:.75rem }
}
`

const dots = (n) => '<span aria-hidden="true" class="v-dots">' + '◆'.repeat(n) + '◇'.repeat(3 - n) + '</span>'
const readings = ['Original', 'Partial', 'Full']

export function encounters(options) {
  const { state, root, save, spend, notify, refresh } = options
  const visits = state.visits
  const { who, visit, gift } = meeting(state, visits.current) || meeting(state, people[0].id)
  const { id, lang, name, place, lines } = who
  const { talks, skill, kept } = visit
  const reading = !lang ? 2 : [0, 1].includes(visit.reading) ? visit.reading : skill === 3 ? 2 : skill ? 1 : 0
  function transcript(line, i) {
    if (!lang || !reading) return line[1]
    return reading === 2 ? line[4] : gloss(who, Math.min(skill, 2), i) || line[1]
  }
  function action(key, title, minutes = 0) {
    return (
      '<button type="button" data-action="' +
      key +
      '">' +
      title +
      (minutes ? ' · ' + minutes + ' min' : '') +
      '</button>'
    )
  }
  function reward() {
    if (id === 'kyd')
      return state.unlocked.includes('Revenge tragedy')
        ? 'You can now write a revenge tragedy.'
        : 'Talk twice to learn revenge tragedy.'
    if (id === 'burbage')
      return state.friends.includes('burbage')
        ? talks >= 3
          ? 'Burbage has shared the beginnings of a lost play.'
          : 'Burbage is your friend. Ask him about the play he remembers.'
        : 'Talk twice to win Burbage’s friendship.'
    if (id === 'joan') {
      if (visit.cannabis) return 'Joan has no more cannabis to offer.'
      return talks < 2
        ? 'After two talks, Joan will show you what was in the parcel.'
        : 'Joan offers cannabis from the parcel. Intoxication +40. ' +
            action('cannabis', 'Accept cannabis', 10)
    }
    if (who.date) {
      if (visit.date) return who.date
      return talks < 2
        ? 'After two talks you may invite ' + name + ' for a walk.'
        : name +
            ' would like a walk alone with you. Love +25 intoxication. ' +
            action('date', 'Go courting', 10)
    }
    return 'Listen for a clue to the writer’s identity. Each visit reveals another line.'
  }

  const panel = document.createElement('section')
  panel.className = 'wl-visits'
  panel.innerHTML = `<style>${style}</style>
    <div class="v-people" role="group" aria-label="Choose whom to visit">
      ${people.map((p) => `<button type="button" data-visit="${p.id}" aria-pressed="${p.id === id}"><small>${p.label}</small><strong>${p.name}</strong></button>`).join('')}
    </div>
    <div class="v-scene">
      <div class="v-row"><h3>${name}</h3><span class="v-label">${place}</span></div>
      <div class="v-row"><small>${who.trade}</small><small>${lang ? who.label : 'Talks'} · ${lang ? skill : talks}/3 ${dots(lang ? skill : talks)}</small></div>
      ${
        lang
          ? `<div class="v-tools v-reading" role="group" aria-label="Read transcript">
        ${readings.map((label, i) => `<button type="button" data-reading="${i}" aria-pressed="${i === reading}" ${i === 2 && skill < 3 ? 'disabled' : ''}>${label}${i === 2 && skill < 3 ? ' at 3/3' : ''}</button>`).join('')}
      </div>`
          : '<p></p>'
      }
      ${lines
        .slice(0, Math.min(talks + 1, lines.length))
        .map(
          (line, i) => `<div class="v-line">
        <p lang="${lang && reading === 0 ? lang : 'en'}">“${transcript(line, i)}”${lang && reading && skill ? `<small lang="${lang}">${line[1]}</small>` : ''}</p>
        <button type="button" data-keep="${i}" ${kept.includes(i) ? 'disabled' : ''}>${kept.includes(i) ? 'Kept' : 'Keep line'}</button></div>`,
        )
        .join('')}
      <div class="v-tools">
        ${talks < 3 ? action('talk', talks ? 'Talk again' : 'Talk', 10) : '<small>Conversation complete</small>'}
        ${lang && skill < 3 ? action('study', 'Study ' + who.label, 15) : ''}
      </div>
      ${lang ? `<p class="v-note">${skill < 3 ? 'Talk or study to improve your ' + who.label + '. ' : ''}Keep a line in its original wording.</p>` : ''}
      <div class="v-aside"><p>${reward()}</p>
        ${gift ? `<p>${skill < gift.required ? 'At ' + who.label + ' ' + gift.required + '/3, ' + name + ' offers you a book.' : visit.packet ? gift.received : gift.offer + ' ' + action('packet', gift.choice)}</p>` : ''}
      </div>
    </div>
    <p class="v-note">These meetings and lines are fiction, including those of Thomas Kyd and Richard Burbage.</p>`

  function commit(minutes = 0, msg = '') {
    save()
    if (msg) notify(msg)
    if (!minutes || !spend(minutes)) refresh()
  }
  panel.addEventListener('click', (event) => {
    const btn = event.target.closest('button')
    if (!btn || btn.disabled) return
    const data = btn.dataset
    if (data.visit) {
      visits.current = data.visit
      return commit()
    }
    if (data.reading !== undefined) {
      visit.reading = Number(data.reading)
      return commit()
    }
    const outcome = actOnVisit({ ...options, id }, data.action || 'keep', Number(data.keep))
    if (outcome) commit(outcome.minutes, outcome.message)
  })
  root.replaceChildren(panel)
}
