// Facts are past-tense verb phrases with William as their subject.
// Keep the in-game record separate from the editorial notices and the sky.
const tidy = (value) => String(value).replace(/\s+/g, ' ').trim().slice(0, 160)
export function record(state, what, minutes = state.minutes) {
  const action = tidy(what)
  if (!action) return false
  const t = minutes % 1440
  const line =
    String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0') + ' · ' + action
  const log = state.today
  if (log.at(-1)?.slice(8) === action || log.includes(line)) return false
  if (log.length >= 155) log.splice(1, 1)
  log.push(line)
  return true
}
export function account(events) {
  if (!events.length) return 'William Shakespeare put the day behind him without making an entry.'
  const seen = new Set()
  const facts = events
    .map((e, i) => ({ hour: Number(e.slice(0, 2)), text: e.slice(8), i }))
    .filter(({ text }) => {
      if (seen.has(text)) return false
      seen.add(text)
      return true
    })
  const weight = (item, i) =>
    i === 0 || i === facts.length - 1
      ? 9
      : /stole|won |rehearsed|learnt|chose|returned|spent time alone|finished|mastered|fell asleep/.test(
            item.text,
          )
        ? 5
        : /entered|talked|visited|worked|spoke|wrote/.test(item.text)
          ? 3
          : 1
  const selected = facts
    .map((v, i) => ({ ...v, w: weight(v, i) }))
    .sort((a, b) => b.w - a.w)
    .slice(0, 5)
    .sort((a, b) => a.i - b.i)
  const join = (items) =>
    items.length < 2 ? items[0] : items.slice(0, -1).join(', ') + ' and ' + items.at(-1)
  const lines = []
  let prior
  for (const item of selected) {
    const part = item.hour < 12 ? 'morning' : item.hour < 18 ? 'afternoon' : 'evening'
    if (prior?.part !== part || prior.items.length >= 2) {
      prior = { part, items: [] }
      lines.push(prior)
    }
    prior.items.push(item.text.replace(/[.]$/, ''))
  }
  return lines
    .map(({ part, items }, i) => {
      const actor =
        i === 0
          ? 'William Shakespeare'
          : lines[i - 1].part !== part
            ? 'In the ' + part + ' he'
            : i === lines.length - 1
              ? 'Lastly he'
              : 'He then'
      return actor + ' ' + join(items) + '.'
    })
    .join(' ')
}
export function finishDay(state, day) {
  const entry = { index: day, events: [...state.today], account: account(state.today), engine: 'Offline' }
  state.days.push(entry)
  state.today = []
  if (state.days.length > 1500) state.days.shift()
  // A night's rest lasts until next morning, with at least eight hours for a late sleeper.
  state.minutes = Math.max(state.minutes, (day + 1) * 1440 + 420)
  return entry
}
export function findEvent(e) {
  if (e.kind === 'place' || e.id.startsWith('person-') || e.id === 'stolen') return ''
  const special = {
    snail: 'stopped to watch a snail outside the green door',
    parrot: 'caught up with an escaped parrot in St Helen’s',
    whisper: 'overheard two women talking by the parish pump',
    chest: 'found a playbook in a coffer',
    petrarch: 'accepted a volume of Petrarch from Marco',
  }
  if (special[e.id]) return special[e.id]
  if (e.kind === 'voice')
    return e.witness ? 'kept a remark by ' + e.witness : 'kept a line in his commonplace book'
  if (e.kind === 'note') return 'wrote a private note'
  if (e.kind === 'gesture') return 'marked a gesture for the stage'
  if (e.kind === 'tune') return 'learnt the tune of “' + tidy(e.title) + '”'
  return 'made a note of “' + tidy(e.title) + '”'
}
