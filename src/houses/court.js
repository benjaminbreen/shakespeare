import { clock } from '../world/clock.js'
import { audience, day, hourName, octoberEvening, serviceAt } from './day.js'
import { commissions, restoreJob } from './commissions.js'
import { retinue } from './retinue.js'
import { observations } from './observe.js'
import { eyes } from './staff.js'
import { readAloud } from '../sound.js'
import { talkOf } from '../ideas/talks.js'
import { suits } from '../audio/suits.js'

const source = 'https://folgerpedia.folger.edu/images/1/1a/ECDbD_1593.pdf#page=34'
const names = { queen: 'Elizabeth I', essex: 'Earl of Essex' }
const { abs, hypot } = Math
const desk = [13.1, 0.04, 20.3]
const sceneAt = {
  presence:
    'The chair of estate is empty. The Queen stands just before it, within sight of every suitor in the room.',
  closet:
    'The pen on the table is cut fine. Beside the Latin book there is a second hand on the English leaves.',
  window: 'Whoever comes to her here must cross the whole length of the gallery in plain view.',
  fire: 'The stone above the fire carries her initials. It is ten years since the date carved beneath them.',
}
export function court(district, game, state, store) {
  state.commission = restoreJob(state.commission)
  const ret = retinue(district, state)
  const work = commissions(game, state, store)
  const study = observations(game, state, store, work)
  const house = district.house
  const { display, say, close } = game
  let service = serviceAt(clock.minutes),
    g,
    elapsed = 0,
    lost = 0,
    lastMinute = -1
  const privateTalk = () => service.key === 'essex'
  const nextLine = () => audience.findIndex((_, i) => !state.heard['audience-' + i])
  function evidence() {
    game.record({
      subject: 'Saturday evening, 13 October',
      text: 'Essex wrote to Anthony Bacon that he had pressed the Queen to make Francis Bacon Attorney General. He reported her objection about age. The letter distinguishes their Saturday meeting from a later argument. It gives no room, clock time or transcript. All eight speeches in this scene are imagined.',
      url: source,
      credit: 'Lambeth Palace Library 653/172 · Colthorpe, pp. 34–35',
    })
  }
  function wait(until) {
    if (until <= clock.minutes) return close()
    const overnight = Math.floor(clock.minutes / day) !== Math.floor(until / day)
    clock.spend(until - clock.minutes)
    if (overnight) {
      state.linen = 'stand'
      state.coat = state.admitted = state.service = false
      for (const id of Object.keys(state.doors)) state.doors[id] = false
    }
    close()
    // Wait at the duty book, clear of both the changing watch and the doors.
    game.place(14, 19, 0.42, 0.04)
    store()
    game.remember()
    const then = serviceAt(clock.minutes)
    say(then.date + ' · ' + hourName(then.now) + ' · ' + then.title)
  }

  function orders() {
    const { date, list, index, now, next, n } = service
    const rows = list
      .slice(1)
      .map(
        (entry, i) =>
          '<li ' +
          (i + 1 === index || (!index && entry.key === 'night') ? 'aria-current="time"' : '') +
          '><time>' +
          hourName(entry.at) +
          '</time><span>' +
          entry.title +
          '</span></li>',
      )
      .join('')
    const choices = []
    if (clock.minutes < octoberEvening) {
      const left = octoberEvening - clock.minutes,
        days = Math.floor(left / day)
      choices.push([
        'Wait for Essex · 13 October, 6 pm · ' +
          (days ? days + 'd ' : '') +
          Math.floor((left % day) / 60) +
          'h ' +
          (left % 60) +
          'm',
        () => wait(octoberEvening),
      ])
    }
    if (n < 31 || (n === 31 && next < 31 * day))
      choices.push(['Wait until ' + hourName(next) + ' · ' + serviceAt(next).title, () => wait(next)])
    choices.push(['The evidence for 13 October', evidence], ['Return to the walk', close])
    const advice = privateTalk()
      ? 'The private audience lasts until seven. The servants’ lodging is across the court to the east. The stair is opposite it.'
      : clock.minutes < octoberEvening
        ? 'On 13 October listen at the gallery hanging at six. Read the lodging list in the east range to get past the stair.'
        : 'That Saturday’s audience is over. The gallery still has its own account of the answer.'
    display(
      'evidence',
      date + ' · ' + hourName(now),
      'The day at Windsor',
      '<div class="court-order"><p>' +
        service.notice +
        '</p><ol>' +
        rows +
        '</ol><p>' +
        advice +
        '</p>' +
        (ret.company.some((m) => m.card.id === 'finch')
          ? '<p>Abel Finch keeps feeling for a letter. Creep near him with <b>Z</b> and press <b>E</b> to watch his hands.</p>'
          : '<p>Use <b>Z</b> to creep close to a bearer of letters or wine. Press <b>E</b> to watch.</p>') +
        work.summary() +
        '<p class="fine">The hours are reconstructed. Waiting brings you back to Kitchen Court. Overnight, borrowed clothes and linen go back and errands lapse.</p></div>',
      choices,
    )
  }

  function update(t, dt, current) {
    g = current
    if (clock.minutes !== lastMinute && (!current.mode || lastMinute < 0)) {
      const old = service
      lastMinute = clock.minutes
      service = serviceAt(lastMinute)
      if (old.key !== service.key || old.n !== service.n) {
        elapsed = lost = 0
        if (!current.hidden && !current.mode && old.n === service.n)
          say(hourName(service.now) + ' · ' + service.title)
      }
    }
    ret.update(service, t, dt, current)
    work.update(service, district.seed, ret.company)
    study.update(current, dt)
    if (!current.mode) lost = Math.max(0, lost - dt)
  }
  function report() {
    const count = audience.filter((_, i) => state.heard['audience-' + i]).length
    display(
      'evidence',
      'Windsor · 13 October',
      'What Will heard',
      '<p>' +
        count +
        ' of ' +
        audience.length +
        ' speeches · Reconstructed dialogue</p>' +
        audience
          .map(([who, text], i) =>
            state.heard['audience-' + i] ? '<p><i>' + names[who] + '</i> &nbsp; ' + text + '</p>' : '',
          )
          .join(''),
      [
        ['Read the court record', evidence],
        ['Return', close],
      ],
    )
  }
  function inspect() {
    if (privateTalk()) return evidence()
    display(
      'evidence',
      service.date + ' · ' + hourName(service.now),
      'Elizabeth I',
      '<p>' +
        sceneAt[service.queen] +
        '</p><p>' +
        service.notice +
        '</p><p class="fine">The Queen’s likeness and this position in the room are interpretations.</p>',
      [
        ['Read the household order', orders],
        ['Take leave', close],
      ],
    )
  }
  function offers(add, hidden) {
    add(desk, 'Read the household orders', orders, 2.39, -1.16)
    const p = g.p
    if (ret.queen.root.visible && !hidden && house.perception(eyes(p), eyes(ret.queen.root.position)).sight) {
      add(
        ret.queen.root.position.toArray(),
        privateTalk() ? 'Read about this audience' : 'Read about the Queen',
        inspect,
        3.5,
        1.12,
      )
    }
    if (hidden && service.n === 13 && service.now < 1080) {
      add(
        district.house.anchors.arras,
        'Wait here until six',
        () => {
          clock.spend(octoberEvening - clock.minutes)
          game.remember()
          say('The gentlemen have withdrawn. Keep still.')
        },
        2.78,
        -1,
      )
    }
    if (hidden && state.heard['audience-0'])
      add(house.anchors.arras, 'Recall the conversation', report, 2.84, -1)
    for (const m of ret.company) {
      if (
        !m.root.visible ||
        p.distanceTo(m.root.position) > 2.16 ||
        !house.perception(eyes(p), eyes(m.root.position)).sight
      )
        continue
      if (m.business && g.writing.field.crouching())
        add(m.root.position.toArray(), 'Watch ' + m.name + '’s hands', () => study.watch(g, m), 2.12, -0.15)
      else add(m.root.position.toArray(), 'Talk to ' + m.name, () => work.talk(g, m), 2.12, 0.34)
    }
  }
  function caught() {
    elapsed = 0
    lost = 4
    state.betrayed = (state.betrayed || 0) + 1
    game.place(-12.75, -2.54, -1.55, 0.02, 4.2)
    say('“Stand back.” The watch has seen you.')
    store()
  }
  // One of the eight speeches goes into the book.
  function hear(i) {
    const id = 'audience-' + i
    if (state.heard[id]) return
    const [role, line] = audience[i]
    state.heard[id] = true
    g.writing.houseEntry(
      {
        id: 'house-' + id,
        kind: 'voice',
        witness: names[role],
        title: '13 October · ' + (i + 1) + ' · ' + names[role],
        text: line,
        place: 'Windsor · Long Gallery',
        tags: ['court', 'Bacon', 'overheard'],
        rarity: i === 7 ? 'rare' : 'common',
        source: 'Imagined speech after Essex’s account, Lambeth Palace Library 653/172',
      },
      i < 7 || !!g.sense,
    )
    store()
  }
  // What can be overheard here, for src/ideas/listen.js: Essex and the Queen
  // from behind the hanging, and otherwise any two of the company who stand
  // together and have not seen Will.
  const face = (m) => (m.said ??= { name: m.name, actor: m, d: m.card ? { female: ['lady', 'maid'].includes(m.card.role), age: m.card.details?.age || 35 } : m, face3: () => ({ x: m.root.position.x, y: m.root.position.y + 1.54, z: m.root.position.z }), saying: (on, other) => ((m.saying = on), (m.partner = other)) })
  function talks(hidden) {
    const p = g?.p
    if (!p) return []
    if (privateTalk()) {
      if (!hidden || lost > 0 || house.perception(eyes(p), eyes(ret.queen.root.position)).sound !== 'clear') return []
      return [{ choices: ['audience'], two: [face(ret.essex), face(ret.queen)], names: [names.essex, names.queen], sheltered: true, reach: 8.5, ok: privateTalk, said: hear, caught }]
    }
    const near = ret.company.filter((m) => m.root.visible && !m.business && hypot(m.root.position.x - p.x, m.root.position.z - p.z) < 8 && abs(m.root.position.y - p.y) < 1.4)
    for (const a of near) for (const b of near) {
      if (a === b || hypot(a.root.position.x - b.root.position.x, a.root.position.z - b.root.position.z) > 3.1) continue
      if (house.perception(eyes(p), eyes(a.root.position)).sound !== 'clear') continue
      const choices = ['crystal', 'dorset', 'suit', 'benevolence', 'trial', 'sapphire', 'reckoning'].filter((id) => talkOf[id].who.every((v, i) => suits[v][0] === +!![a, b][i].card.role.match(/lady|maid/)))
      if (!choices.length) continue
      const two = [face(a), face(b)]
      return [{ choices, two, said: (i, w) => two.forEach((s, k) => s.saying(k === w, k ? a : b)), stop: () => two.forEach((s) => s.saying(false, null)) }]
    }
    return []
  }
  function listen(dt, hidden, quiet, moving, clue) {
    const p = g.p
    if (!privateTalk()) return false
    const near = hypot(p.x + 20, p.z + 1.8)
    if (near > 8.5 || abs(p.y - 4.2) > 1.25) {
      elapsed = 0
      return false
    }
    const heard = house.perception(eyes(p), eyes(ret.queen.root.position)).sound
    if (heard === 'none') {
      elapsed = 0
      return false
    }
    if (!hidden || !quiet || moving > 0.2 || lost > 0 || heard !== 'clear') {
      elapsed = 0
      if (lost > 0) clue('They have fallen silent. You can still try the other end of the arras.')
      else if (hidden) clue('They don’t know that you are here.')
      else if (near < 2.5) clue('“Give us leave.” The Queen waits for you to go.')
      else clue('Essex has the Queen’s ear. Slip behind the hanging to hear them.')
      return true
    }
    const i = nextLine()
    if (i < 0) {
      clue('Their voices fall away. The eight speeches are in your book.')
      return true
    }
    const [role, line] = audience[i]
    const seconds = 1.4 + line.length * 0.037
    if (!elapsed) readAloud(line, { voice: role })
    elapsed += dt
    clue(names[role] + '  ·  “' + line + '”', Math.min(1, elapsed / seconds))
    if (elapsed >= seconds) {
      elapsed = 0
      hear(i)
    }
    return true
  }
  return {
    update,
    offers,
    orders,
    listen,
    talks,
    caught,
    privateTalk,
    free: ret.free,
    get people() {
      return ret.people
    },
    get service() {
      return service
    },
    get lead() {
      return work.lead()
    },
    debug() {
      return {
        service: service.key,
        now: service.now,
        queen: service.queen,
        lead: work.lead(),
        nextLine: nextLine(),
        people: ret.people
          .filter((m) => m.root.visible || m.card)
          .map((m) => ({
            name: m.name,
            id: m.card?.id || m.kind,
            role: m.dress || m.kind,
            business: m.business?.kind,
            raised: m.business?.raised,
            position: m.root.position.toArray(),
            post: m.card?.post,
          })),
      }
    },
  }
}
