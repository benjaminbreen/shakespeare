import styles from './conversation.css?raw'
import { actOnVisit, answer, exchange, gloss } from '../encounters.js'
import { print } from '../marks.js'
import { here, ownWords, said } from '../../game/speaking.js'

const button = (action, label, disabled = false) =>
  `<button type="button" data-act="${action}" ${disabled ? 'disabled' : ''}>${label}</button>`

// One camera and one set of controls for every speaker. Only the position in
// the transcript and the clues for missed replies are local to this meeting.
export function conversation(context) {
  const { root, state, id, close, save, spend, reaction, sound } = context
  const initial = exchange(state, id)
  if (!initial) throw new Error('No dialogue for this speaker.')
  const { who, visit, gift } = initial
  const panel = document.createElement('section')
  panel.className = 'conversation'
  panel.setAttribute('aria-label', 'Conversation with ' + who.name)
  panel.tabIndex = -1
  let page = visit.talks
  let missed = new Set()
  let message = ''
  const reheard = visit.talks > 0
  state.visits.current = id
  save()
  const spokenLine = (i) => who.lines[i][1] + (who.lang ? ' [' + who.lines[i][4] + ']' : '')
  // Words of the player's own, after the replies written for them.
  const blank = ownWords({
    id: 'visit-' + id,
    about: () => ({
      person: `${who.name}, ${who.trade}.${who.lang ? ` Born where ${who.label} is spoken, and speaks English well enough, with a foreigner's plainness. Answers him in English.` : ''}`,
      talking_to: 'Will Shakespeare, a player and maker of plays, not yet thirty, whom they know a little',
      where: here(context.place),
      before: state.friends.includes(id) ? 'They are friends.' : 'They have talked a few times.',
    }),
    answered(text) {
      const speech = panel.querySelector('.say-speech')
      speech.innerHTML = '<blockquote></blockquote>'
      speech.firstChild.textContent = '“' + text + '”'
      // The line to keep is the one written for them.
      const keep = panel.querySelector('.say-keep')
      keep.style.visibility = 'hidden'
      keep.querySelector('button').disabled = true
      context.voice?.(text)
    },
  })

  function draw(move = true) {
    const { question, hint } = exchange(state, id)
    const reading = gloss(who, visit.skill, page)
    const present = page === visit.talks
    const line = who.lines[page]
    const ask = present && question
    const friend = state.friends.includes(id)
    const kept = visit.kept.includes(page)
    const offered = gift && visit.skill >= gift.required && !visit.packet
    context.present?.(!!offered)
    context.voice?.(line[1])
    const invitation = who.date && visit.talks >= 2 && !visit.date
    const clue = message || (ask ? hint : '')
    panel.innerHTML = `<style>${styles}</style>
    <div class="say-inside">
      <div class="say-name">
        <h2>${who.name}</h2>
        <span>${friend ? 'Friend' : who.trade.split(',')[0]}</span>
        ${button('leave', 'Farewell&nbsp; ×')}
      </div>
      <div class="say-progress">
        <span aria-hidden="true">${[1, 2, 3].map((i) => `<b class="${visit.skill >= i ? 'filled' : ''}"></b>`).join('')}</span>
        ${who.label} ${visit.skill}/3
        ${
          visit.talks
            ? `<div class="say-pages">
          ${button('earlier', '‹', !page)}
          <span>${page + 1} / ${visit.talks + 1}</span>
          ${button('later', '›', present)}</div>`
            : ''
        }
      </div>
      <div class="say-speech${move ? ' new-line' : ''}" aria-live="polite" aria-atomic="true">
        <blockquote lang="${who.lang}">“${line[1]}”</blockquote>
        ${reading ? `<p class="say-gloss">[${reading}]</p>` : ''}
        ${clue ? `<p class="say-clue">${clue}</p>` : ''}
      </div>
      <div class="say-keep">
        ${button('keep', print('quill') + (kept ? 'In your notebook' : 'Keep line'), kept)}
        ${ask ? '<span>Reply · 10 min</span>' : ''}
      </div>
      ${
        ask
          ? `<div class="say-replies">${question.replies
              .map(
                ([reply], i) =>
                  `<button type="button" data-reply="${i}" ${missed.has(i) ? 'disabled' : ''}><span>${i + 1}</span>${reply}</button>`,
              )
              .join('')}</div>`
          : ''
      }
      ${!present ? button('return', 'Resume conversation →') : ''}
      ${
        present && gift && (offered || visit.packet)
          ? `<div class="say-gift ${visit.packet ? 'received' : ''}">
        ${print(gift.id)}<div>${offered ? gift.offer : gift.received}
          ${offered ? button('packet', gift.choice + ' →') : ''}</div>
      </div>`
          : ''
      }
      ${present && who.date && visit.date ? `<p class="say-clue">${who.date}</p>` : ''}
      ${present && invitation ? `<div class="say-offer">${button('date', 'Go courting · 10 min')}<span>Intoxication +25${state.life.skills.wooing < 3 ? ' · Wooing +1' : ''}</span></div>` : ''}
    </div>`
    for (const [action, label] of [
      ['earlier', 'Earlier line'],
      ['later', 'Next line'],
    ]) {
      panel.querySelector('[data-act=' + action + ']')?.setAttribute('aria-label', label)
    }
    panel.querySelector('[data-act=keep]').setAttribute('title', 'Keep line · F')
    if (present) {
      said('visit-' + id, spokenLine(page))
      const after = panel.querySelector('.say-replies') || panel.querySelector('.say-keep')
      if (blank) {
        blank.dataset.number = ask ? question.replies.length + 1 : ''
        after.after(blank)
      }
    }
    if (move) {
      panel.scrollTop = 0
      panel.focus({ preventScroll: true })
    }
  }
  function choose(b) {
    if (!b || b.disabled) return
    const key = b.dataset.act
    if (key === 'leave') return close()
    if (['earlier', 'later', 'return'].includes(key)) {
      page = key === 'return' ? visit.talks : page + (key === 'earlier' ? -1 : 1)
      message = ''
      sound?.('filter')
      draw()
      return
    }
    const replying = b.hasAttribute('data-reply')
    const index = Number(b.dataset.reply)
    const result = replying ? answer(context, page, index) : actOnVisit(context, key, page)
    if (!result) return
    if (result.hint) {
      missed.add(index)
      message = result.hint
      sound?.('filter')
      reaction?.('puzzle')
      draw(false)
      panel.querySelector('.say-clue')?.scrollIntoView({ block: 'nearest' })
      return
    }
    save()
    if (result.minutes && spend(result.minutes)) return
    if (replying) {
      message = result.message?.startsWith('✦') ? result.message : ''
      if (message && exchange(state, id).hint) message += ' ' + exchange(state, id).hint
      missed.clear()
      page = visit.talks
      sound?.('accept')
      reaction?.('agree')
    }
    if (key === 'packet') reaction?.('gift')
    if (key === 'date') {
      sound?.('combine')
      reaction?.('agree')
    }
    draw(replying)
    if (key === 'packet') panel.querySelector('.say-gift')?.scrollIntoView({ block: 'nearest' })
    if (key === 'date') panel.scrollTop = panel.scrollHeight
  }

  function keydown(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing || !panel.isConnected) return
    // Someone writing in the blank line has every key but Escape.
    if (e.composedPath()[0] instanceof HTMLInputElement) return
    if (blank?.isConnected && e.key === blank.dataset.number) {
      e.preventDefault()
      e.stopImmediatePropagation()
      return blank.querySelector('input').focus()
    }
    const action = { ArrowLeft: 'earlier', ArrowRight: 'later', f: 'keep' }[e.key]
    const target = action
      ? `[data-act="${action}"]`
      : /^[1-9]$/.test(e.key)
        ? `[data-reply="${Number(e.key) - 1}"]`
        : ''
    if (!target) return
    e.stopImmediatePropagation()
    e.preventDefault()
    if (!e.repeat) choose(panel.querySelector(target))
  }
  root.classList.add('in-street-conversation')
  root.append(panel)
  if (reheard) reaction?.('listen')
  draw()
  panel.addEventListener('click', (e) => choose(e.target.closest('button')))
  window.addEventListener('keydown', keydown, true)
  return () => {
    root.classList.remove('in-street-conversation')
    window.removeEventListener('keydown', keydown, true)
    blank?.leave()
    panel.remove()
  }
}
