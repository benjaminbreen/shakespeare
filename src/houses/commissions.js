import { rng } from '../motion.js'
import { posts, roster } from './roll.js'
import { serviceAt } from './day.js'

// One prospect per watch. Source, confidant, rival, object and countersign
// are chosen once. After acceptance the two listeners wait for Will.
const passwords = [
  ['The falcon has lost a bell.', 'A bell may betray the falcon.', 'I heard it strike at six.'],
  ['The mill is stopped.', 'Yet the river runs.', 'Send for the miller.'],
  ['A light in the west window.', 'Let it burn until the tide turns.', 'Put it out at once.'],
  ['What grows under the snow?', 'The grass that hides the graves.', 'A very early primrose.'],
  ['The garden door stands open.', 'The key is in the lock.', 'I shall tell the gardener.'],
]
export function errand(service, seed, cards) {
  const r = rng(seed + service.n * 7883 + service.index * 581)
  const pick = (a) => a[Math.floor(r() * a.length)]
  const upper = (m) => posts[m.post][2] > 1
  const source = pick(cards.filter((m) => !upper(m) && !m.id.startsWith('visitor-')))
  const target = pick(cards.filter((m) => upper(m)))
  const other = pick(cards.filter((m) => m !== source && m !== target))
  return {
    when: (service.n - 1) * 1440 + service.at,
    seed,
    day: service.n,
    id: service.n + '-' + service.index,
    source,
    target,
    other,
    type: pick(['word', 'parcel', 'witness']),
    password: pick(passwords),
    reverse: r() > 0.5,
  }
}
// Derive cast and dialogue from the roll, including on an imported save.
export function restoreJob(record) {
  if (
    !record ||
    !Number.isSafeInteger(record.when) ||
    record.when < 0 ||
    !Number.isInteger(record.seed) ||
    record.seed < 1 ||
    record.seed > 999999
  )
    return null
  const service = serviceAt(record.when)
  const job = errand(service, record.seed, roster(service, record.seed))
  if (record.report) job.report = job.target.reply
  if (['kept', 'lost', 'sold'].includes(record.end)) job.end = record.end
  return job
}
export const where = (m) => m.name + ' · ' + posts[m.post][0]
const first = (m) => m.name.split(' ')[0]
function request(job) {
  const { source, target, other, type, password } = job
  if (type === 'word')
    return (
      'Tell ' +
      target.name +
      ' this. “' +
      password[0] +
      '” Bring no paper. If challenged answer “' +
      password[1] +
      '”'
    )
  if (type === 'witness')
    return (
      'Learn what ' +
      target.name +
      ' said of ' +
      target.item +
      '. I would have the very words. Be quick. ' +
      other.name +
      ' would pay to have them first.'
    )
  return (
    'I have ' +
    source.item +
    ' for ' +
    target.name +
    '. Put it into the right hand. If ' +
    other.name +
    ' ask for it, you have seen nothing.'
  )
}

export function commissions(game, state, store) {
  const { close, display, say } = game
  let prospect
  function update(service, seed, company) {
    const job = state.commission
    if (job && !job.end && job.day !== service.n) {
      state.commission = null
      say('The watch has changed. Your errand has lapsed.')
    }
    if (prospect?.id !== service.n + '-' + service.index && !pending())
      prospect = errand(
        service,
        seed,
        company.map((m) => m.card),
      )
  }
  function pending() {
    const c = state.commission
    return c && !c.end ? c : null
  }
  function lead() {
    const c = pending()
    if (!c) return state.commission?.id === prospect?.id ? '' : prospect && where(prospect.source)
    return where(c.report ? c.source : c.target)
  }
  function summary() {
    const c = pending()
    if (c) {
      const goal = c.report
        ? 'Repeat the words to ' + c.source.name + ' or sell them to ' + c.other.name + '.'
        : request(c)
      return (
        '<p>' +
        goal +
        '</p><p><i>' +
        where(c.report ? c.source : c.target) +
        '<br>' +
        where(c.other) +
        '</i></p>'
      )
    }
    return lead()
      ? '<p>For work, find ' + lead() + '.</p>'
      : '<p>The next watch will bring other business.</p>'
  }
  function talk(g, m) {
    const who = m.card
    function speak(line, choices = []) {
      if (who.id === 'ruth' && line === who.line) {
        game.sayLine(line)
        choices.push(['Let me hear the fourth part', () => {
          g.writing.learnTune('fourth', 'Windsor')
          game.playTune('fourth', 'quartet')
          close()
        }])
      }
      g.focus = m
      display('speech', who.trade, who.name, '<p>“' + line + '”</p>', [...choices, ['Take leave', close]])
    }
    const job = pending()
    function finish(outcome, line) {
      job.end = outcome
      const honest = outcome === 'kept'
      if (honest) state.goodWord = true
      if (outcome === 'sold') state.informant = true
      state.finished = (state.finished || 0) + 1
      g.writing.houseEntry({
        id: 'house-job-' + job.id,
        kind: 'voice',
        text: line,
        witness: who.name,
        title:
          who.name +
          ' · ' +
          (honest ? 'A confidence kept' : outcome === 'sold' ? 'A confidence sold' : 'A wrong answer'),
        source: 'An invented errand at Windsor',
        place: 'Windsor',
        tags: ['court', 'service', outcome],
        rarity: 'rare',
      })
      store()
      speak(line, [
        [
          honest
            ? 'Keep the name for the usher'
            : outcome === 'sold'
              ? 'Keep the tip about the watch'
              : 'Leave the stair',
          () => {
            close()
            say(
              honest
                ? 'A good word · The usher will admit you.'
                : outcome === 'sold'
                  ? 'You know the watchman’s turn. You can risk a longer look.'
                  : 'The opportunity has passed.',
            )
          },
        ],
      ])
    }
    if (job) {
      const { source, target, other, type, password } = job
      if (who.id === other.id && (type !== 'witness' || job.report)) {
        speak(
          type === 'witness'
            ? 'A penny for the very words. Two, if you speak them plainly.'
            : 'I can save you the stair. Give me what ' + first(source) + ' sent.',
          [
            [
              type === 'witness' ? 'Repeat the words' : 'Betray the confidence',
              () =>
                finish(
                  'sold',
                  'I thank you. Now hear this. The watchman walks the gallery, and turns ever at the chimney.',
                ),
            ],
            ['Refuse', () => speak('You are an honest fool. You might have had money for it.')],
          ],
        )
        return
      }
      if (who.id === target.id) {
        if (type === 'word') {
          const answers = [
            [password[1], () => finish('kept', 'That is the right answer. Give my name at the stair.')],
            [
              password[2],
              () => finish('lost', 'That is not the answer. I shall not trust you with the next word.'),
            ],
          ]
          speak(password[0] + ' And the answer?', job.reverse ? answers.reverse() : answers)
        } else if (type === 'parcel') {
          speak('What hath ' + first(source) + ' sent me?', [
            [
              'Hand over ' + source.item,
              () => finish('kept', 'I have looked for this. I thank you. Say I sent you, if the usher asks.'),
            ],
          ])
        } else {
          job.report = target.reply
          store()
          speak(target.reply, [
            [
              'Remember the words',
              () => {
                close()
                say('Return to ' + source.name + ', or tell ' + other.name + '.')
              },
            ],
          ])
        }
        return
      }
      if (who.id === source.id) {
        if (job.report)
          speak('Did you hear it all?', [
            [
              'Report what you heard',
              () =>
                finish(
                  'kept',
                  'Those are the very words. I thank you. Give my name at the stair.',
                ),
            ],
          ])
        else
          speak(request(job), [
            ['Where shall I go?', () => speak(where(target) + '. Beware of ' + where(other) + '.')],
          ])
        return
      }
    }
    if (!job && prospect.source.id === who.id && prospect.id !== state.commission?.id) {
      speak(who.line, [
        [
          'Ask for work',
          () => {
            speak(request(prospect), [
              [
                'Give your word',
                () => {
                  state.commission = prospect
                  store()
                  close()
                  say('Find ' + where(prospect.target))
                },
              ],
            ])
          },
        ],
      ])
    } else
      speak(who.line, [
        [
          'Keep that line',
          () => {
            g.writing.keep(who.name, who.line, 'voice', true)
            close()
          },
        ],
      ])
  }
  return { talk, update, lead, summary, pending }
}
