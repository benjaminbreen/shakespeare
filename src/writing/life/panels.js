import { shops, skills, slots, goods } from './goods.js'
import { stock, offer, trade, price, level } from './trade.js'
import { icon, stamp, compass } from './insignia.js'
import { commission } from './work.js'

const list = Object.entries
const esc = (x) =>
  String(x ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
const button = (op, html, more = '') =>
  '<button type="button" data-life="' + op + '" ' + more + '>' + html + '</button>'
const pips = (n) =>
  '<span class="pips" aria-label="' +
  n +
  ' of 3">' +
  [1, 2, 3].map((i) => '<i class="' + (i <= n ? 'full' : '') + '"></i>').join('') +
  '</span>'
const phases = ['Untrained', 'A beginning', 'Practised', 'Accomplished']
const introductions = {
  italian: 'Listen for Marco near the fruit cart in Cheapside.',
  french: 'Find Colette near Paul’s Churchyard.',
  spanish: 'Practise with Inés in Visits.',
  wooing: 'An evening together can teach more than a manual.',
  fencing: 'A steady hand makes tips easier to win.',
  etiquette: 'Learn the niceties of the court.',
}
const meter = (name, mark, n) =>
  '<div class="meter">' +
  icon(mark) +
  '<span>' +
  name +
  '<i><b style="width:' +
  n +
  '%"></b></i></span><em>' +
  n +
  '</em></div>'
const tab = (id, text, selected) => button('tab:' + id, text, 'aria-pressed="' + (id === selected) + '"')
const kinds = { book: 'Books', clothing: 'Clothes', food: 'Food', drink: 'Drink', medicine: 'Apothecary' }
const worn = (s, id) => s.life.equipped[goods[id].slot] === id

function lessons(s) {
  return list(skills)
    .map(([id, sk]) => button('skill:' + id, sk.name + pips(level(s, id)), 'class="talent"'))
    .join('')
}
function skillNote(s, id) {
  const book = Object.values(goods).find((q) => q.skill === id)
  const work = Object.values(shops).find((q) => q.skill === id)
  return (
    '<strong>' +
    skills[id].name +
    ' · ' +
    phases[level(s, id)] +
    '</strong><p>' +
    (introductions[id] || '') +
    (book ? ' Study <i>' + book.name + '</i>.' : '') +
    (work ? ' Earn more at the ' + work.name.toLowerCase() + '’s stall.' : '') +
    '</p>'
  )
}
function wear(s) {
  return list(slots)
    .map(([key, label]) => {
      const id = s.life.equipped[key],
        name = goods[id]?.name || 'Bareheaded'
      return button(
        'slot:' + key,
        icon(key) + '<span>' + label + '<small>' + name + '</small></span>',
        'title="' + name + '"',
      )
    })
    .join('')
}

export function counter({ root, state: s, target, time, model, close, finish, sound, ring, place, chat, sought }) {
  const shopId = target?.id,
    shop = shops[shopId],
    life = s.life
  const wrap = document.createElement('section')
  wrap.className = shop ? 'counter trading' : 'counter personal'
  wrap.setAttribute('aria-label', shop ? shop.name : 'William Shakespeare')
  root.append(wrap)
  const q = (sel) => wrap.querySelector(sel)
  const compact = matchMedia('(max-width: 800px), (max-height: 530px)')
  let tabId = shop ? 'buy' : 'bag',
    chosen = shop?.stock[0] || 'cap',
    filter = '',
    skillId = 'latin',
    items = [],
    stopGame
  let toastTimer
  const identity = shop ? target.name : 'William Shakespeare'
  wrap.innerHTML =
    '<div class="life-head">' +
    '<span class="life-time"></span>' +
    button('leave', icon('close'), 'title="Return to London · Esc" aria-label="Return to London"') +
    '</div>' +
    '<div class="condition">' +
    '<h1>' +
    identity +
    '</h1><div class="whereabouts">' +
    esc(place) +
    '</div>' +
    (shop
      ? '<p class="profession">' +
        shop.name +
        '</p>' +
        (chat ? button('chat', 'Talk to ' + target.name + ' →') : '')
      : '<div class="meters"></div><div class="arts"><h2>Skills</h2><div class="talents"></div><div class="skill-note"></div></div>') +
    '</div>' +
    (!shop
      ? '<div class="studio-turn">' +
        compass() +
        '<div class="fade-floor"></div></div>' +
        '<div class="turn-pad">' +
        button('left', '‹', 'aria-label="Turn left"') +
        '<span>Drag to turn</span>' +
        button('right', '›', 'aria-label="Turn right"') +
        '</div><div class="apparel"></div>'
      : '') +
    '<div class="stores"><div class="store-top"><h2>' +
    (shop ? shop.name : 'Satchel') +
    '</h2><div class="purse" title="12 pence to a shilling, 20 shillings to a pound">' +
    icon('coin') +
    '<span></span></div></div>' +
    '<div class="sections"></div><div class="contents"></div><div class="particulars"></div>' +
    '<div class="gain" role="status" hidden></div></div>'
  function feedback(text) {
    const toast = q('.gain')
    toast.textContent = text
    toast.hidden = false
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => (toast.hidden = true), 2200)
  }
  function refresh() {
    q('.life-time').textContent = time()
    q('.purse span').textContent = price(life.pence)
    if (shop) return
    // Whether he is looked for, and by what. It follows a change of clothes.
    const line = sought?.()
    q('.meters').innerHTML =
      meter('Energy', 'sun', s.energy) +
      meter('Intoxication', 'moon', s.intoxication) +
      (line ? '<p class="sought">' + esc(line) + '</p>' : '')
    q('.talents').innerHTML = lessons(s)
    q('.apparel').innerHTML = wear(s)
    q('.skill-note').innerHTML = skillNote(s, skillId)
  }
  function choices() {
    if (shop)
      return ['buy', 'sell', 'work'].map((key, i) => tab(key, ['Buy', 'Sell', 'Work'][i], tabId)).join('')
    return (
      tab('bag', 'All', tabId) +
      tab('books', 'Books', tabId) +
      tab('wear', 'Clothes', tabId) +
      tab('food', 'Stores', tabId) +
      (compact.matches ? tab('skills', 'Skills', tabId) : '')
    )
  }
  function details() {
    model.present(goods[chosen]?.kind === 'book' && tabId !== 'work' && tabId !== 'skills' ? chosen : '')
    const panel = q('.particulars')
    if (tabId === 'skills') {
      panel.innerHTML = skillNote(s, skillId)
      return
    }
    if (tabId === 'work' || !chosen) {
      panel.innerHTML = ''
      return
    }
    const id = chosen,
      item = goods[id],
      op = shop ? tabId : 'use'
    const a = offer(s, shopId, op, id)
    const owned = life.bag[id] || 0
    const count = shop
      ? 'In your bag · ' + owned
      : item.lessons
        ? (life.studied[id] || 0) + ' / ' + item.lessons + ' read'
        : kinds[item.kind]
    const charge = a.minutes ? ' · ' + a.minutes + ' min' : a.pence ? ' · ' + price(Math.abs(a.pence)) : ''
    const use = shop && owned && offer(s, null, 'use', id)
    panel.innerHTML =
      '<div class="item-note"><h3>' +
      item.name +
      '</h3><small>' +
      count +
      '</small></div>' +
      '<p>' +
      item.description +
      '</p><div class="values">' +
      '<span>' +
      (a.ok ? item.benefit : a.message) +
      '</span>' +
      (use?.ok ? button('use', use.action + (use.minutes ? ' · ' + use.minutes + ' min' : '')) : '') +
      button(op, a.action + charge, 'class="take" ' + (a.ok ? '' : 'disabled')) +
      '</div>'
  }
  function select(id, scroll = true) {
    chosen = id
    for (const row of wrap.querySelectorAll('[data-pick]')) {
      const on = row.dataset.pick === id
      row.setAttribute('aria-pressed', String(on))
      if (on && scroll) row.scrollIntoView({ block: 'nearest' })
    }
    details()
  }
  function display(keep = false) {
    stopGame?.()
    stopGame = null
    refresh()
    const box = q('.contents')
    const top = keep ? box.scrollTop : 0
    if (tabId === 'skills' && !compact.matches) tabId = 'bag'
    q('.sections').innerHTML = choices()
    items = []
    if (tabId === 'work') {
      model.present(false)
      const a = offer(s, shopId, 'work')
      box.innerHTML =
        '<div class="task">' +
        icon(shop.needs ? goods[shop.needs].kind : 'coin') +
        '<h3>' +
        shop.job +
        '</h3><p>' +
        (a.ok ? 'Earn ' + price(a.pence) + ' · ' + a.minutes + ' minutes' : a.message) +
        '</p>' +
        (shop.skill
          ? '<small>' + skills[shop.skill].name + ' adds ' + level(s, shop.skill) + 'd to the pay.</small>'
          : '') +
        (a.ok
          ? '<div class="earn">' +
            button('work', 'Take the job', 'class="take"') +
            button('bonus', 'Try for a tip ✦') +
            '</div>'
          : '') +
        '</div>'
      q('.particulars').innerHTML = ''
      return
    }
    if (tabId === 'skills') {
      box.innerHTML = lessons(s)
      details()
      return
    }
    if (shop) items = shop.stock.filter((id) => tabId === 'buy' || life.bag[id])
    else {
      items = Object.keys(life.bag)
        .filter((id) => {
          const { slot, kind } = goods[id]
          if (tabId === 'wear') return slot && (!filter || slot === filter)
          if (tabId === 'books') return kind === 'book'
          if (tabId === 'food') return !slot && kind !== 'book'
          return true
        })
        .sort((a, b) => +worn(s, a) - +worn(s, b))
    }
    if (!items.includes(chosen)) chosen = items[0]
    const empty = shop
      ? 'You carry nothing this seller trades in.'
      : tabId === 'books'
        ? 'Look for Ruth’s book sign near St Paul’s.'
        : tabId === 'wear'
          ? 'Visit Cicely by the Little Conduit.'
          : 'Find a grocer or a bread seller in Cheapside.'
    const rows = items
      .map((id) => {
        const item = goods[id],
          owned = life.bag[id] || 0
        const detail =
          tabId === 'buy'
            ? stock(s, shopId, id)
              ? price(item.price)
              : 'Sold out'
            : tabId === 'sell'
              ? price(Math.floor(item.price / 2))
              : worn(s, id)
                ? 'Worn'
                : owned > 1
                  ? '× ' + owned
                  : item.skill
                    ? pips(level(s, item.skill))
                    : item.memory?.rarity === 'rare'
                      ? '✦'
                      : ''
        return button(
          'pick:' + id,
          stamp(item, id) + '<span>' + item.name + '</span><small>' + detail + '</small>',
          'data-pick="' + id + '"',
        )
      })
      .join('')
    box.innerHTML =
      (filter ? button('showAll', '‹ All clothes', 'class="all-clothes"') : '') +
      (rows || '<p class="no-stock">' + empty + '</p>')
    box.scrollTop = top
    select(chosen, !keep)
  }
  function apply(op, bonus = 0) {
    const id = chosen
    const result = trade(s, shopId, op, id, bonus)
    if (!result.ok) {
      display(true)
      feedback(result.message)
      return
    }

    const item = goods[id]
    const acts = {
      buy: 'bought',
      sell: 'sold',
      use: {
        book: 'read',
        clothing: result.action === 'Wear' ? 'put on' : 'took off',
        food: 'ate',
        drink: 'drank',
        medicine: 'examined',
      }[item?.kind],
    }
    result.event =
      op === 'work'
        ? 'earned ' + price(result.pence) + ' from ' + target.name
        : acts[op] +
          ' ' +
          (item.name.startsWith('Will’s') ? item.name.replace('Will’s', 'his') : 'the ' + item.name) +
          (shop && op !== 'use' ? ' at ' + target.name + '’s stall' : '')
    ring(result.skill ? 'skill' : result.pence ? 'coin' : item?.slot ? 'cloth' : 'use')
    model.react()
    if (finish(result, op, id)) return
    if (result.skill) skillId = result.skill
    display(true)
    if (result.pence && !matchMedia('(prefers-reduced-motion:reduce)').matches)
      q('.purse').animate(
        [{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }],
        { duration: 330 },
      )
    feedback(
      op === 'work'
        ? 'Earned ' + price(result.pence) + (bonus ? ' including a ' + price(bonus) + ' tip' : '')
        : result.message,
    )
  }
  function click(e) {
    const btn = e.target.closest('[data-life]')
    if (!btn || btn.disabled) return
    const [op, id] = btn.dataset.life.split(':')
    if (op === 'leave') return close()
    if (op === 'chat') return chat()
    if (op === 'left' || op === 'right') {
      model.rotate(op === 'left' ? -1 : 1)
      return
    }
    if (op === 'pick') {
      select(id, false)
      sound('tick')
      return
    }
    if (op === 'tab' || op === 'showAll' || op === 'slot') {
      sound('fold')
      filter = op === 'slot' ? id : ''
      tabId = op === 'tab' ? id : 'wear'
      if (filter) chosen = life.equipped[id]
      display()
    }
    if (op === 'skill') {
      skillId = id
      for (const b of wrap.querySelectorAll('.talent'))
        b.classList.toggle('chosen', b.dataset.life === 'skill:' + id)
      if (tabId === 'skills') details()
      else q('.skill-note').innerHTML = skillNote(s, id)
      sound('tick')
    }
    if (op === 'bonus') {
      sound('open')
      stopGame = commission(q('.task'), ring, (n) => apply('work', n), level(s, 'fencing'))
    }
    if (['work', 'buy', 'sell', 'use'].includes(op)) apply(op)
  }
  function keys(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (stopGame && ['Space', 'Enter'].includes(e.code)) {
      if (!e.repeat) stopGame.hit()
    } else if (['ArrowDown', 'ArrowUp'].includes(e.code) && items.length) {
      const dir = e.code === 'ArrowDown' ? 1 : -1
      select(items[(items.indexOf(chosen) + dir + items.length) % items.length])
      sound('tick')
      q('[aria-pressed="true"][data-pick]')?.focus({ preventScroll: true })
    } else if (
      e.code === 'Enter' &&
      !e.repeat &&
      (e.composedPath()[0]?.dataset?.pick || !wrap.contains(e.composedPath()[0]))
    ) {
      q('.take:enabled')?.click()
    } else if (['ArrowLeft', 'ArrowRight'].includes(e.code)) {
      const tabs = [...q('.sections').querySelectorAll('button')]
      const i = tabs.findIndex((n) => n.getAttribute('aria-pressed') === 'true')
      tabs[(i + (e.code === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length].click()
    } else return
    e.stopImmediatePropagation()
    e.preventDefault()
  }
  display()
  const resize = () => display()
  compact.addEventListener('change', resize)
  wrap.addEventListener('click', click)
  window.addEventListener('keydown', keys, true)
  return () => {
    stopGame?.()
    clearTimeout(toastTimer)
    compact.removeEventListener('change', resize)
    window.removeEventListener('keydown', keys, true)
    wrap.remove()
  }
}
