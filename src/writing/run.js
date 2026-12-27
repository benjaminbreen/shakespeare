import { cast, createStage, enlist } from './company.js'
import { byId, pairFrom, seven } from '../suit/men.js'
import { price } from './life/trade.js'
import { acts, direct, doors, marks as places, poses, readStage, thingNames, writeStage } from './staging.js'
import { uid } from './ledger.js'
import { marks, rankNames, tier } from './inspirations.js'
import { onShelf } from '../ideas/shelf.js'
import { isShakespeare } from './parts.js'
import { scoreScene, yardReaction } from './score.js'
import { airs, arrangement, music, musicLabel, phraseGuide, setGesture, spoken, tuneSelect } from './tunes.js'
import { partFor } from '../audio/tunes.js'
import { stageSound } from './stage-sound.js'

const gestures = {
  speak: ['Speech', ''],
  aside: ['Aside', ''],
  double: ['Double take', 'Looks once, turns away, then looks again.'],
  bow: ['Bow', 'Bows to the company.'],
  angry: ['Anger', 'Raises a hand in anger.'],
  shrug: ['Shrug', 'Answers with a shrug.'],
  stumble: ['Stumble', 'Loses a step and recovers.'],
  silent: ['Silence', 'Holds still for a beat.'],
}
const business = [
  ['The late bow', 'bow', 'Mistakes a cough for applause and bows to the empty yard.'],
  ['A dancing lesson', 'stumble', 'Trips over a loose board and turns the stumble into a dance.'],
  ['A familiar face', 'double', 'Spies a creditor in the gallery. Looks again, very slowly.'],
  ['The lost cue', 'shrug', 'Waits for a cue. The other player waits too. Shrugs at the yard.'],
  ['A fly intervenes', 'angry', 'Strikes at a fly just as the other player leans in.'],
  ['The wrong door', 'speak', 'If this be the way out, why am I here again?'],
]
function invention(scene) {
  const heard = scene.lines.filter((l) => l.gesture === 'speak' && l.text.trim())
  const adlibs = [
    ...business,
    [
      'The missing words',
      'silent',
      'A coughing fit swallows the speech. The other player answers the silence.',
    ],
    ['A cup too many', 'stumble', 'Bows to the wrong person, then tries to pass it off as a dance.'],
  ]
  const last = heard
    .at(-1)
    ?.text.trim()
    .split(/\s+/)
    .slice(-4)
    .join(' ')
    .replace(/[.,!?:;]+$/u, '')
  if (last) adlibs.push(['An echo', 'speak', '“' + last + '”? Why, that was my very thought.'])
  const options = adlibs.filter(([title]) => title !== scene.improv?.title)
  const [title, gesture, text] = options[Math.floor(Math.random() * options.length)]
  return {
    id: uid(),
    speaker: Math.random() < 0.5 ? 0 : 1,
    title,
    gesture,
    text,
    kept: false,
    adopted: false,
  }
}
const esc = (x) =>
  String(x ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const style = `
.wl-run {container-type:inline-size; max-width:82rem; margin:auto; font-family:var(--serif); color:var(--ink); line-height:1.32}
.wl-run * {box-sizing:border-box; min-width:0}
.wl-run button,.wl-run select,.wl-run textarea {
  font:inherit; color:inherit; background:var(--panel); border:1px solid var(--rule);
  border-radius:4px; padding:.45rem .65rem; min-height:40px
}
.wl-run textarea { display:block; resize:vertical; width:100%; min-height:3.9rem }
.wl-run button,.wl-run select {cursor:pointer}
.wl-run :is(button,textarea,select):focus-visible {outline:2px solid var(--gold);outline-offset:1px}
.wl-run button:hover:not(:disabled),.wl-run select:hover {color:var(--gold); border-color:var(--gold)}
.wl-run button:disabled {opacity:.55; cursor:default}
.wl-run .r-label { font:600 .7rem/1.4 system-ui; text-transform:uppercase; letter-spacing:.09em; color:var(--gold) }
.wl-run small { font-size:.9rem; color:var(--muted) }
.wl-run .r-desk { display:grid; grid-template-columns:minmax(0,1fr) minmax(14rem,23%); gap:1rem }
.wl-run .r-frame { border:1px solid var(--rule); background:var(--panel); border-radius:4px; overflow:hidden }
.wl-run .r-stage { width:100%; aspect-ratio:1.91; max-height:49vh; min-height:185px; background:#251818; color:#f4d1a2 }
.wl-run .r-caption {padding:.55rem 1rem; text-align:center; font-size:1.16rem; min-height:5.7em; display:grid; align-content:center; overflow-wrap:anywhere; max-height:9em; overflow:auto}
.wl-run .r-caption i{font-style:italic; color:var(--muted)}
.wl-run .r-caption span:last-child {white-space:pre-line}
.wl-run .r-caption .r-verse {display:block; color:var(--gold)}
.wl-run .r-caption .r-told {color:inherit}
.wl-run .r-track {height:3px; background:var(--rule)}
.wl-run .r-track span {display:block; height:100%; width:100%; background:var(--gold); transform:scaleX(0); transform-origin:left}
.wl-run .r-controls {display:flex; gap:.4rem; align-items:center; padding:.5rem; flex-wrap:wrap}
.wl-run .r-controls small {margin-left:auto; font-variant-numeric:tabular-nums}
.wl-run [data-run=play],.wl-run [data-run=adopt] {color:var(--gold); border-color:var(--gold); background:color-mix(in srgb,var(--gold) 9%,var(--panel))}
.wl-run .r-notes {display:flex; flex-direction:column; gap:.7rem}
.wl-run .r-cast {display:grid; gap:.65rem}
.wl-run .r-cast label {display:grid; gap:.24rem; overflow-wrap:anywhere}
.wl-run select {width:100%; text-overflow:ellipsis}
.wl-run .r-appeal {margin-top:auto; display:grid; gap:.28rem; padding-top:.6rem; border-top:1px solid var(--rule)}
.wl-run .r-appeal strong {font-size:1.45rem; font-weight:400; color:var(--gold)}
.wl-run .r-appeal strong small{font-size:1rem}
.wl-run .r-yard {border-top:1px solid var(--rule); padding-top:.5rem; margin-top:.3rem; max-height:14rem; overflow:auto}
.wl-run .r-yard p {margin:.2rem 0}
.wl-run .r-rare {flex-basis:100%;font-size:1rem;overflow-wrap:anywhere}
.wl-run .r-rare summary {cursor:pointer;color:var(--gold);padding:.4rem 0}
.wl-run .r-rare ul {list-style:none;padding:0;margin:0;max-height:12rem;overflow:auto}
.wl-run .r-rare li {border-top:1px solid var(--rule);padding:.3rem 0}
.wl-run .r-rare b {float:right;color:var(--gold);margin-left:.4em;font-weight:400}
.wl-run .r-rare small {display:block}
.wl-run .r-business {margin-top:1rem; background:var(--panel); border-inline-start:2px solid var(--gold); padding:.75rem 1rem; overflow-wrap:anywhere}
.wl-run .r-business[hidden],.wl-run .r-business:empty {display:none}
.wl-run .r-business p {margin:.3rem 0}
.wl-run .r-script {display:grid; gap:.2rem}
.wl-run .r-title {display:flex; align-items:center; justify-content:space-between; gap:.6rem; margin:.96rem 0 .5rem}
.wl-run .r-title h3 {margin:0; font-size:1.3rem; font-weight:normal}
.wl-run .r-line {display:grid; gap:.45rem; grid-template-columns:2.6rem minmax(7rem,16%) minmax(7rem,15%) minmax(0,1fr) auto; align-items:center; padding:.46rem .32rem; border-top:1px solid var(--rule)}
.wl-run .r-line.r-active {background:color-mix(in srgb,var(--gold) 8%,transparent); box-shadow:inset 2px 0 var(--gold)}
.wl-run .r-line [data-tune] {grid-column:2/-2; width:min(100%,22rem); color:var(--gold)}
.wl-run .r-acts {display:flex; align-items:center; gap:.15rem}
.wl-run .r-meta {grid-column:4; font-size:.86rem; color:var(--muted)}
.wl-run .r-meta b {color:var(--gold); font-weight:400}
.wl-run [data-preview],.wl-run [data-delete],.wl-run [data-alt] {border-color:transparent; background:transparent; color:var(--muted); font-size:1.12rem; padding:.2rem; min-width:2.1rem}
.wl-run [data-preview] {font-size:.83rem; color:var(--gold)}
.wl-run [data-alt] {font-size:1rem}
.wl-run .r-title .r-tools {display:flex; gap:.4rem; align-items:center}
.wl-run .r-title .r-tools button {border-color:transparent; background:transparent; color:var(--gold); min-height:0; padding:.2rem .4rem}
.wl-run .r-read {max-width:52rem}
.wl-run .r-read .r-line {grid-template-columns:minmax(5.4rem,8.5rem) minmax(0,1fr) auto; align-items:baseline; gap:0 .8rem; padding:.2rem .32rem; border-top-color:transparent}
.wl-run .r-read .r-who {background:none; border:0; padding:0; min-height:0; text-align:end; font-size:.86rem; letter-spacing:.05em; color:var(--gold); overflow-wrap:anywhere}
.wl-run .r-read .r-who em {display:block; letter-spacing:0; color:var(--muted)}
.wl-run .r-read textarea {min-height:0; resize:none; overflow:hidden; padding:.14rem .3rem; border-color:transparent; background:transparent; font-size:1.08rem; line-height:1.35}
.wl-run .r-read textarea:is(:hover,:focus) {border-color:var(--rule)}
.wl-run .r-read [data-how=move] textarea {font-style:italic; color:var(--muted)}
.wl-run .r-read .r-meta {grid-column:2; padding:0 .36rem .12rem}
.wl-run .r-read [data-alt] {min-height:0; opacity:.6}
.wl-run .r-read :is(.r-enter,.r-other,.r-exit) {margin:0; font-style:italic; color:var(--muted); grid-column:2}
.wl-run .r-read .r-enter {grid-column:1/-1; text-align:center; padding:.5rem 0 .2rem}
.wl-run .r-read .r-exit {text-align:end; padding-top:.2rem}
.wl-run .r-read .r-other {padding:0 .36rem}
.wl-run .r-caption .r-seen {font-size:.92em; padding-top:.15rem}
.wl-run .r-stagework {grid-column:2/-2; display:flex; flex-wrap:wrap; gap:.2rem .9rem}
.wl-run .r-stagework label {display:flex; align-items:baseline; gap:.3rem; font-size:.94rem; color:var(--muted); white-space:nowrap}
.wl-run .r-stagework select {width:auto; max-width:13rem; font-size:.94rem; min-height:0; padding:.1rem .2rem; border-color:transparent; background:transparent; color:var(--ink)}
.wl-run .r-stagework select:is(:hover,:focus-visible) {border-color:var(--rule)}
.wl-run .r-read .r-line:is(:hover,:focus-within) [data-alt] {opacity:1; color:var(--gold)}
.wl-run .r-parts {display:grid; grid-template-columns:1fr auto; gap:.1rem .6rem; font-size:.94rem; margin:0}
.wl-run .r-parts :is(dt,dd) {margin:0}
.wl-run .r-parts dd {text-align:end; font-variant-numeric:tabular-nums}
.wl-run .r-parts dd small {font-size:.8em}
.wl-run .r-parts .r-why {grid-column:1/-1; font-size:.86rem; color:var(--muted)}
@container(max-width:790px){
 .wl-run .r-all {display:flex; flex-direction:column}
 .wl-run .r-desk {display:contents}
 .wl-run .r-notes {order:2; margin-top:1.2rem}
 .wl-run [data-run=add] {align-self:start}
 .wl-run .r-stage {aspect-ratio:1.58}
 .wl-run .r-cast {grid-template-columns:repeat(2,minmax(0,1fr)); gap:.65rem}
 .wl-run .r-notes {gap:.35rem}
 .wl-run .r-appeal strong {font-size:1.17rem}
 .wl-run .r-line {grid-template-columns:2.2rem minmax(0,1fr) minmax(0,1fr) auto; gap:.3rem}
 .wl-run textarea {grid-column:1/-1; grid-row:2}
 .wl-run .r-meta {grid-column:1/-1}
 .wl-run .r-read .r-line {grid-template-columns:minmax(0,1fr) auto; gap:0 .3rem; padding:.3rem .2rem}
 .wl-run .r-read .r-who {grid-column:1; text-align:start; min-height:0}
 .wl-run .r-read .r-who em {display:inline; margin-inline-start:.4em}
 .wl-run .r-read textarea {grid-column:1; grid-row:2; min-height:0}
 .wl-run .r-read .r-acts {grid-column:2; grid-row:1/3; align-self:center}
 .wl-run .r-read [data-alt] {min-height:42px; min-width:42px}
 .wl-run .r-read .r-meta {grid-column:1/-1; grid-row:3}
 .wl-run .r-read .r-who,.wl-run .r-title .r-tools button {min-height:0}
 .wl-run select {padding-inline:.3rem}
 .wl-run button,.wl-run select {min-height:44px}
}
@container(max-width:420px){
 .wl-run .r-controls {gap:.25rem;padding:.35rem}
 .wl-run .r-controls button {padding:.3rem .46rem}
 .wl-run .r-caption {font-size:1.03rem; padding:.5rem}
}
`

export function rehearse({ root, state, scene, play, collect, spend, change, edit, save, house, lab = !house }) {
  const joined = house?.company() || []
  enlist(joined)
  const panel = document.createElement('section')
  const known = airs(state.book)
  const choices = { ...gestures }
  if (known.length) for (const [id, name] of Object.entries(music)) choices[id] = [name, '']
  const sound = stageSound(play, scene)
  panel.className = 'wl-run'
  // Whom Will has: Todd from the start, those who have come in with him, and
  // anybody of the town who has joined. The Writing Lab has no streets to find
  // them in, so there he has the seven, and only Burbage has to be won.
  const has = (id) =>
    !byId[id] || !!byId[id].start || joined.some((p) => p.id === id) || (lab && seven.has(id) && (id !== 'burbage' || state.friends.includes(id)))
  scene.cast = pairFrom(scene.cast, has)
  const all = [...seven].every(has)
  const role = (i) => scene.roles[i]?.name.trim() || (i ? 'Second player' : 'First player')
  const allowed = (p) => has(p.id)
  const player = (i) => cast.find((p) => p.id === scene.cast[i])
  const $ = (s) => panel.querySelector(s)
  const button = (key, label, disabled = false) =>
    `<button type="button" data-run="${key}" ${disabled ? 'disabled' : ''}>${label}</button>`
  panel.innerHTML = `<style>${style}</style>
    <div class="r-all">
    <div class="r-desk">
      <div>
        <div class="r-frame">
          <div class="r-stage"></div>
          <div class="r-caption" aria-live="polite" aria-atomic="true"></div>
          <div class="r-track"><span></span></div>
          <div class="r-controls">
            ${button('play', '▶ Play it')}${button('restart', 'Restart')}${button('next', 'Next ›')}
            <small></small>
          </div>
        </div>
        <div class="r-business" aria-live="polite"></div>
      </div>
      <aside class="r-notes">
        <div class="r-label">The company</div>
        <div class="r-cast"></div>
        <small>${lab ? (all ? 'All seven are with you.' : 'Befriend Burbage in Visits to cast him.') : all ? 'All seven of the suit are with you. Other players in the town may join.' : 'Find the others in the town and ask them.'}</small>
        <div class="r-appeal">
          <span class="r-label">Audience appeal</span>
          <strong></strong>
          <dl class="r-parts r-basis"></dl>
          <div class="r-yard" aria-live="polite" hidden></div>
          <details class="r-rare" hidden><summary></summary><ul></ul></details>
        </div>
      </aside>
    </div>
    <div class="r-title"><h3></h3><div class="r-tools"><small>${scene.by ? 'Written with ' + esc(scene.by) + ' · ' : ''}15 min per rehearsal</small>${button('full', '')}</div></div>
    <div class="r-script"></div>
    ${button('add', '＋ Add line')}
    </div>`
  // A scene made from ideas opens as a script to read and play. Who says a
  // line, and how, are behind “Edit”.
  let full = !scene.situation
  root.replaceChildren(panel)
  let stage
  try {
    stage = createStage($('.r-stage'), sound.noise)
  } catch (err) {
    $('.r-stage').textContent = 'The 3D stage needs WebGL 2. You can still read the scene through.'
    console.warn('Stage unavailable', err)
  }
  const gesture = (line) => (Object.hasOwn(choices, line.gesture) ? line.gesture : 'speak')
  const track = $('.r-track span')
  const caption = $('.r-caption')
  const lines = scene.lines
  // Who goes where, and when. It is worked out again after any change.
  const tuned = (line) => line.tune && partFor(line.tune, arrangement(gesture(line)))
  const shows = () => /\b(?:sheet|libel|broadside)\b/i.test(scene.action + ' ' + lines.map((l) => l.text).join(' '))
  let plan, shown
  const blocked = () => (plan ||= direct({ ...scene, lines: lines.map((l) => ({ ...l, gesture: gesture(l) })) }, tuned))
  const changed = () => (plan = null)
  function mount() {
    if (shown === blocked()) return
    stage?.load((shown = plan), shows())
  }
  const takes = () => (Number.isSafeInteger(scene.takes) ? scene.takes : 0)
  let mode = 'idle',
    index = -1,
    elapsed = 0,
    duration = 0,
    last = 0,
    frame = 0,
    dead = false
  function notes() {
    const pair = [player(0), player(1)]
    $('.r-cast').innerHTML = [1, 0]
      .map(
        (i) => `<label>
      <span>${esc(role(i))}</span>
      <select data-cast="${i}" aria-label="Cast ${esc(role(i))}">
        ${cast.filter((p) => allowed(p) || seven.has(p.id)).map((p) => `<option value="${p.id}" ${allowed(p) ? '' : 'disabled'} ${pair[i] === p ? 'selected' : ''}>${p.name}${!allowed(p) ? ' · Not with you' : ''}</option>`).join('')}
      </select>
      <small>${pair[i].skill} · ${Math.round(pair[i].rating * 100)}/100</small>
    </label>`,
      )
      .join('')
    appeal(pair)
  }
  function appeal(pair = [player(0), player(1)]) {
    const sc = scoreScene(state.book, state.plays, play, scene, pair)
    $('.r-appeal strong').innerHTML =
      `${sc.total}<small>/100${sc.takes ? ' · ' + sc.takes + (sc.takes === 1 ? ' take' : ' takes') : ''}</small>`
    const part = (name, n, most, why) =>
      `<dt>${name}</dt><dd>${n}<small> / ${most}</small></dd>` + (why ? `<div class="r-why">${esc(why)}</div>` : '')
    const draw = pair.some((p) => p.id === 'burbage') ? 'Burbage draws a crowd' : ''
    const sung = lines.some((l) => l.gesture === 'song' && l.text.trim() && pair[l.speaker].skill === 'Ballads')
    $('.r-basis').innerHTML =
      part('Ideas', sc.ideas, 45) +
      part('Together', sc.synergy, 15, sc.synergyNote) +
      part('Players', sc.cast, 30, draw || (sung ? pair.find((p) => p.skill === 'Ballads').name + ' sings' : '')) +
      part('Practice', sc.practice, 10)
    const details = $('.r-rare')
    details.hidden = !sc.items.length
    if (details.hidden) return
    details.querySelector('summary').textContent = 'Ideas in this scene'
    details.querySelector('ul').innerHTML =
      sc.items
        .map(
          (item) =>
            `<li><b>+${item.points}</b>${marks[item.rank] ? marks[item.rank] + ' ' : ''}${esc(item.title)}
         <small>${esc(rankNames[item.rank])}${item.reused ? ' · used before, so half' : ''}</small>
       </li>`,
        )
        .join('')
  }
  // Those Will asked to come. They hear the next full take, and say what
  // they thought of it.
  function yard(told, pence = 0) {
    const box = $('.r-yard'), names = house?.coming() || []
    box.hidden = !told?.length && !names.length && !pence
    box.innerHTML = box.hidden ? '' : '<span class="r-label">In the yard</span>' + (told?.length
      ? told.map((p) => `<p>${esc(p.name)}: “${esc(p.says)}”</p>`).join('')
      : names.length ? `<p>${esc(names.join(', '))}</p>` : '') + (pence ? `<p>In the box: ${price(pence)}</p>` : '')
  }
  function improv() {
    const pick = scene.improv
    $('.r-business').innerHTML = pick
      ? `<div class="r-label">Improvised · ${esc(pick.title)}</div>
      <p>${esc(role(pick.speaker))} · ${esc(pick.text)}</p>
      <div class="r-controls">${button('keep', pick.kept ? 'Kept' : 'Keep line', pick.kept)}
      ${button('adopt', pick.adopted ? 'Added' : 'Add to script · 10 min', pick.adopted)}</div>`
      : ''
  }
  const prefix = scene.id + '-line'
  const pinned = (i) => play.locks?.includes(prefix + i)
  const from = (line) => (line.ideaId ? state.book.find((e) => e.id === line.ideaId) : null)
  // The few idlers in the yard answer each line as it ends, and what they made
  // of it stays under the line.
  const heard = new Set()
  function answer(i) {
    heard.add(lines[i])
    mark(i)
    sound.yard(yardReaction(lines[i], { book: state.book, play }))
  }
  const took = { laughed: 'They laughed', listened: 'They listened', coughed: 'Somebody coughed' }
  function under(line) {
    const e = from(line)
    const yard = takes() > 0 || heard.has(line) ? yardReaction(line, { book: state.book, play }) : ''
    return [
      e ? `<b>${marks[tier(e)] || '·'}</b> ${esc(e.title)}` : '',
      isShakespeare(line, e) ? esc(onShelf(e.source)?.[0] || 'Shakespeare’s words') : '',
      yard ? `<b data-yard="${yard}">${took[yard]}</b>` : '',
    ]
      .filter(Boolean)
      .join(' · ')
  }
  const alter = (line, i) =>
    line.alts?.length > 1
      ? `<button type="button" data-alt="${i}" title="Another wording" aria-label="Another wording for line ${i + 1}">↻</button>`
      : ''
  const words = (line, i) =>
    `<textarea rows="${full ? 2 : 1}" data-line="${i}" aria-label="Words or direction for line ${i + 1}" placeholder="${spoken(line) ? 'Write a line…' : 'Stage direction…'}">${esc(line.text)}</textarea>`
  const reading = (line, i) => {
    const g = gesture(line)
    const { print } = blocked().beats[i]
    const how = spoken(line) ? (g === 'song' ? musicLabel(line) : print.how) : ''
    return `${print.before.map((p) => `<p class="r-enter">${esc(p)}</p>`).join('')}<button type="button" class="r-who" data-preview="${i}" title="Hear this line">${esc(role(line.speaker))}${how ? '<em>' + esc(how) + '</em>' : ''}</button>
      ${words(line, i)}
      <div class="r-acts">${alter(line, i)}</div>
      ${print.other ? `<p class="r-other">${esc(print.other)}</p>` : ''}${print.after.map((p) => `<p class="r-exit">${esc(p)}</p>`).join('')}`
  }
  const editing = (line, i) => `
      <button type="button" data-preview="${i}" aria-label="Preview line ${i + 1}" title="Preview line ${i + 1}">▶</button>
      <select data-speaker="${i}" aria-label="Speaker for line ${i + 1}">${[0, 1].map((j) => `<option value="${j}" ${line.speaker === j ? 'selected' : ''}>${esc(role(j))}</option>`).join('')}</select>
      <select data-gesture="${i}" aria-label="Gesture for line ${i + 1}">${Object.entries(choices)
        .map(
          ([key, [label]]) =>
            `<option value="${key}" ${key === gesture(line) ? 'selected' : ''}>${label}</option>`,
        )
        .join('')}</select>
      ${words(line, i)}
      <div class="r-acts">
        ${alter(line, i)}
        <button type="button" data-delete="${i}" title="Remove line" aria-label="Remove line ${i + 1}">×</button>
      </div>
      ${line.tune ? tuneSelect(line, i, known, esc) : ''}
      <div class="r-stagework">${moves(line, i)}</div>`
  // What the two of them do during a line, as four menus. “As they will” leaves
  // it to the players.
  const pick = (i, key, label, chosen, options) =>
    `<label>${label}<select data-stage="${i}" data-part="${key}">${[['', 'as they will'], ...options]
      .map(([v, name]) => `<option value="${v}" ${v === (chosen || '') ? 'selected' : ''}>${esc(name)}</option>`)
      .join('')}</select></label>`
  const doing = [...Object.entries(poses), ...Object.entries(acts).filter(([, a]) => a.print).map(([id, a]) => [id, a.print.replace(' {t}', '')])]
  const through = { left: 'the left door', right: 'the right door', curtain: 'the hangings', above: 'the gallery' }
  const ins = Object.keys(doors).map((d) => ['enter ' + d, 'comes in by ' + through[d]])
  const outs = Object.keys(doors).map((d) => ['exit ' + d, 'goes out by ' + through[d]])
  function moves(line, i) {
    const { me, they } = readStage(line.stage)
    const standing = Object.entries(places).filter(([id]) => !['stool', 'chair', 'bench', 'table', 'bed', 'stall'].includes(id) || (scene.set || '').includes(id))
    const going = [...standing.map(([id, m]) => [id, m.menu]), ...ins, ...outs]
    const where = (p) => (p.exit ? 'exit ' + p.exit : p.to || (p.enter ? 'enter ' + p.enter : ''))
    return (
      pick(i, 'to', 'Goes', where(me), going) +
      (spoken(line) ? pick(i, 'act', 'Does', me.act || me.pose, doing) : '') +
      (acts[me.act]?.thing ? pick(i, 'thing', 'With', me.thing || acts[me.act].thing, Object.entries(thingNames)) : '') +
      pick(i, 'theirTo', esc(role(1 - line.speaker)) + ' goes', where(they), going) +
      pick(i, 'theirAct', 'and', they.act || they.pose, doing)
    )
  }
  function restage(line, part, value) {
    const now = readStage(line.stage)
    const who = part.startsWith('their') ? now.they : now.me
    if (part === 'to' || part === 'theirTo') {
      const [first, ...rest] = value.split(' ')
      delete who.exit
      if (first === 'enter' || first === 'exit') {
        who[first] = rest.join(' ')
        delete who.to
        if (first === 'exit') delete who.enter
      } else if (value) who.to = value
      else for (const key of ['to', 'enter']) delete who[key]
    } else if (part === 'thing') who.thing = value
    else {
      for (const key of ['thing', 'act', 'pose']) delete who[key]
      if (value) who[poses[value] ? 'pose' : 'act'] = value
    }
    line.stage = writeStage(now) || undefined
    if (!line.stage) delete line.stage
  }
  function fit(area) {
    if (full || !area) return
    area.style.height = 'auto'
    area.style.height = area.scrollHeight + 2 + 'px'
  }
  function script() {
    changed()
    const box = $('.r-script')
    box.classList.toggle('r-read', !full)
    $('.r-title h3').textContent = full ? (known.length ? 'Words, gestures & music' : 'Words & gestures') : 'The script'
    $('[data-run=full]').textContent = full ? 'Read' : 'Edit'
    $('[data-run=full]').hidden = !lines.length
    $('[data-run=add]').hidden = !full
    box.innerHTML =
      lines
        .map((line, i) => {
          const note = under(line)
          return `<div class="r-line" data-row="${i}" data-how="${spoken(line) ? 'speech' : 'move'}">${full ? editing(line, i) : reading(line, i)}${note ? `<div class="r-meta">${note}</div>` : ''}</div>`
        })
        .join('') || '<small>Add a line to start rehearsing.</small>'
    if (!full) for (const area of box.querySelectorAll('textarea')) fit(area)
    for (const row of panel.querySelectorAll('[data-row]')) {
      if (!pinned(row.dataset.row)) continue
      const tip = 'Unlock this cue in Lines to edit it.'
      row.title = tip
      for (const el of row.querySelectorAll('select,textarea,[data-delete],[data-alt]')) el.disabled = true
      const mark = row.querySelector('[data-delete]')
      if (!mark) continue
      mark.textContent = '◆'
      mark.title = tip
      mark.setAttribute('aria-label', tip)
    }
  }
  // What stands under a line, kept true while its words change.
  function mark(i) {
    const row = $('[data-row="' + i + '"]'), note = under(lines[i])
    let el = row?.querySelector('.r-meta')
    if (!note || !row) return el?.remove()
    if (!el) row.append((el = Object.assign(document.createElement('div'), { className: 'r-meta' })))
    el.innerHTML = note
  }
  function controls() {
    const playing = mode === 'playing'
    $('.r-business').hidden = playing || mode === 'paused'
    const playButton = $('[data-run=play]')
    playButton.textContent = playing ? 'Ⅱ Pause' : mode === 'paused' ? '▶ Resume' : takes() ? '▶ Rehearse' : '▶ Play it'
    playButton.disabled = $('[data-run=restart]').disabled = !lines.length
    $('[data-run=next]').disabled = index + 1 >= lines.length
    $('.r-controls small').textContent =
      mode === 'finished'
        ? 'Take ' + takes()
        : (index < 0 ? '' : index + 1 + ' / ') +
          lines.length +
          (index < 0 ? (lines.length === 1 ? ' line' : ' lines') : '')
    $('.r-active')?.classList.remove('r-active')
    if (mode !== 'finished') $('[data-row="' + index + '"]')?.classList.add('r-active')
  }
  let verses, guide, phrase
  // A long speech is shown a sentence or two at a time, as it is spoken.
  const count = (s) => s.split(/\s+/).length
  function phrases(text) {
    const parts = []
    for (const s of text.match(/[^.?!]+[.?!]*[”’"]*\s*/g) || [text]) {
      if (parts.length && count(parts.at(-1) + s) <= 22) parts[parts.length - 1] += s
      else parts.push(s)
    }
    return parts.map((s) => s.trim())
  }
  function show(line) {
    const words = line.text.trim() || choices[gesture(line)][1] || '…'
    const print = lines[index] === line ? blocked().beats[index].print : { before: [], how: line.gesture === 'aside' ? 'aside' : '', other: '', after: [] }
    const label = [role(line.speaker), musicLabel(line) || (spoken(line) ? print.how : '')].filter(Boolean).join(' · ')
    const seen = [...print.before, print.other].filter(Boolean).join(' ')
    const sung = line.gesture === 'song' && line.text.trim()
    verses = sung ? words.split(/\n+/) : []
    guide = sung ? phraseGuide(line.tune) : []
    if (verses.length !== guide.length) verses = []
    const beat = lines[index] === line && blocked().beats[index]
    const told = !sung && spoken(line) && beat && count(words) > 26
    if (told) {
      verses = phrases(words)
      guide = verses.map((_, i) => ({ at: beat.lead + (beat.say * verses.slice(0, i).reduce((n, v) => n + count(v), 0)) / count(words) }))
      verses = verses.map((v, i) => (i ? '' : '“') + v + (i === verses.length - 1 ? '”' : ''))
    }
    phrase = -1
    caption.innerHTML = `<span class="r-label">${esc(label)}</span><span>${sung ? '<span class="r-verse">' + esc(words) + '</span>' : told ? '<span class="r-verse r-told"></span>' : line.tune && !line.text.trim() ? '♪' : spoken(line) ? '“' + esc(words) + '”' : '<i>' + esc(words) + '</i>'}</span>${seen ? `<i class="r-seen">${esc(seen)}</i>` : ''}`
    sing()
    caption.scrollTop = 0
  }
  function sing() {
    if (!verses?.length) return
    const next = Math.max(0, guide.findLastIndex((p) => p.at <= elapsed))
    if (next === phrase) return
    phrase = next
    $('.r-verse').textContent = verses[phrase]
  }
  function cancel() {
    cancelAnimationFrame(frame)
    sound.cancel()
    frame = last = 0
  }
  function reset() {
    cancel()
    mode = 'idle'
    index = -1
    stage?.pause(false)
    mount()
    stage?.rest()
    track.style.transform = 'scaleX(0)'
    caption.innerHTML =
      '<span class="r-label">The Rose · Rehearsal</span><span>' +
      esc(scene.action || scene.title || 'Ready for the first line.') +
      '</span>'
    controls()
  }
  function assign() {
    stage?.setCast([player(0).id, player(1).id])
    notes()
  }
  function pause() {
    cancel()
    mode = 'paused'
    stage?.pause(true)
    controls()
  }
  function resume() {
    if (mode === 'paused') sound.cue(lines[index], elapsed)
    mode = 'playing'
    last = 0
    stage?.pause(false)
    controls()
    frame = requestAnimationFrame(tick)
  }
  function cue(i, preview = false) {
    if (!lines[i]) return
    cancel()
    index = i
    const line = lines[i]
    elapsed = 0
    mount()
    duration = blocked().beats[i].lasts
    stage?.pause(false)
    stage?.play(i)
    sound.cue(line)
    show(line)
    track.style.transform = 'scaleX(' + index / lines.length + ')'
    if (preview) {
      mode = 'preview'
      controls()
      if (line.tune || verses.length) frame = requestAnimationFrame(tick)
    } else {
      mode = 'playing'
      resume()
    }
  }
  function finish() {
    mode = 'finished'
    scene.takes = takes() + 1
    scene.improv = invention(scene)
    const score = scoreScene(state.book, state.plays, play, scene, [player(0), player(1)]).total
    const told = house?.played(score)
    const pence = house?.gather?.({ score, scene: scene.id, men: cast.filter(allowed).length }) || 0
    state.life.pence = Math.min(999999, state.life.pence + pence)
    if (spend(15) || dead) return
    yard(told, pence)
    const pick = scene.improv
    // Everyone has gone in, and one of them comes back out through the hangings.
    const more = { ...pick, stage: 'enter curtain, front, stay / stay' }
    stage?.load((shown = direct({ id: pick.id, situation: scene.situation, cast: scene.cast, roles: scene.roles, lines: [more] })))
    stage?.play(0)
    sound.cue(pick)
    caption.innerHTML =
      '<span class="r-label">Take ' + takes() + ' · Improvised</span><span>' + esc(pick.title) + '</span>'
    controls()
    notes()
    script()
    improv()
  }
  function tick(now) {
    if (dead || (mode !== 'playing' && mode !== 'preview')) return
    if (last) elapsed += Math.max(0, now - last) / 1000
    last = now
    const part = Math.min(1, elapsed / duration)
    sing()
    track.style.transform = 'scaleX(' + (index + part) / lines.length + ')'
    if (part < 1) frame = requestAnimationFrame(tick)
    else if (mode === 'preview') cancel()
    else {
      answer(index)
      if (index + 1 < lines.length) cue(index + 1)
      else finish()
    }
  }
  function onHide() {
    if (!document.hidden) return
    if (mode === 'playing') pause()
    else cancel()
  }
  function preview(i) {
    cue(i, true)
    $('.r-frame').scrollIntoView({ block: 'nearest' })
  }
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button')
    if (!b || b.disabled || dead) return
    const d = b.dataset
    if (d.preview !== undefined) return preview(+d.preview)
    if (d.alt !== undefined) {
      const i = +d.alt
      if (pinned(d.alt)) return
      const line = lines[i]
      if (!line?.alts?.length) return
      const cur = line.text.trim()
      if (cur && !line.alts.includes(cur)) line.alts = [cur, ...line.alts.slice(0, 3)]
      const at = line.alts.indexOf(cur)
      line.text = line.alts[(at + 1) % line.alts.length]
      const area = $('[data-line="' + i + '"]')
      if (area) area.value = line.text
      changed()
      fit(area)
      mark(i)
      if (index === i) show(line)
      appeal()
      edit()
      return
    }
    if (d.delete !== undefined) {
      if (pinned(d.delete)) return
      // Pins in the dialogue editor use indices within this scene.
      if (play.locks)
        play.locks = play.locks.map((key) => {
          if (!key.startsWith(prefix)) return key
          const i = Number(key.slice(prefix.length))
          return Number.isInteger(i) && i > Number(d.delete) ? prefix + (i - 1) : key
        })
      lines.splice(+d.delete, 1)
      appeal()
      script()
      reset()
      edit()
      return
    }
    const pick = scene.improv
    const origin = 'Imagined improvisation in ' + play.title
    switch (d.run) {
      case 'play':
        if (mode === 'playing') return pause()
        if (mode === 'paused') return resume()
        return cue(0)
      case 'restart':
        return cue(0)
      case 'next':
        return cue(index + 1, mode !== 'playing')
      case 'full':
        full = !full
        return script()
      case 'add':
        lines.push({ text: '', speaker: lines.length ? 1 - lines.at(-1).speaker : 0, gesture: 'speak' })
        script()
        reset()
        edit()
        $('[data-line="' + (lines.length - 1) + '"]')?.focus()
        return
      case 'keep':
        if (!pick || pick.kept) return
        pick.kept = true
        collect(
          {
            id: 'take-' + pick.id,
            title: pick.title,
            text: pick.text,
            kind: pick.gesture === 'speak' ? 'voice' : 'gesture',
            place: 'The Rose',
            source: origin,
            tags: ['rehearsal', pick.gesture],
            rarity: 'rare',
          },
          'quiet',
        )
        save()
        if (pick.adopted) appeal()
        improv()
        return
      case 'adopt':
        if (!pick || pick.adopted) return
        change(() => {
          lines.push({ text: pick.text, speaker: pick.speaker, gesture: pick.gesture })
          // An improvised cue can be adopted before or after it is kept.
          // Its rare effect starts only once the player has done both.
          play.sources.push({
            id: 'take-' + pick.id,
            sceneId: scene.id,
            title: pick.title,
            field: pick.gesture === 'speak' ? 'Speech' : 'Direction',
            value: pick.text,
            engine: 'Rehearsal',
            source: origin,
          })
          pick.adopted = true
        }, 10)
        return
    }
  })
  panel.addEventListener('change', (e) => {
    if (e.target.disabled) return
    const { dataset: d, value } = e.target
    if (d.cast !== undefined) {
      const i = +d.cast
      if (!cast.some((p) => p.id === value && allowed(p))) return
      if (value === player(1 - i).id) scene.cast[1 - i] = player(i).id
      scene.cast[i] = value
      changed()
      reset()
      assign()
      edit()
    } else if (d.speaker !== undefined) {
      lines[+d.speaker].speaker = Number(value)
      script()
      appeal()
      edit()
      cue(+d.speaker, true)
    } else if (d.tune !== undefined) {
      lines[+d.tune].tune = value
      changed()
      edit()
      cue(+d.tune, true)
    } else if (d.gesture !== undefined) {
      const line = lines[+d.gesture]
      const before = choices[gesture(line)][1]
      setGesture(line, value, known[0])
      if (!spoken(line)) restage(line, 'act', '')
      if (!line.text.trim() || line.text === before) line.text = choices[value][1]
      script()
      $('[data-gesture="' + d.gesture + '"]').focus({ preventScroll: true })
      appeal()
      edit()
      cue(+d.gesture, true)
    } else if (d.stage !== undefined) {
      restage(lines[+d.stage], d.part, value)
      script()
      panel.querySelector(`[data-stage="${d.stage}"][data-part="${d.part}"]`)?.focus({ preventScroll: true })
      edit()
      cue(+d.stage, true)
    }
  })
  panel.addEventListener('input', (e) => {
    if (e.target.disabled || e.target.dataset.line === undefined) return
    const i = +e.target.dataset.line
    const line = lines[i]
    line.text = e.target.value
    changed()
    fit(e.target)
    mark(i)
    appeal()
    if (index === i) show(line)
    edit()
  })
  assign()
  script()
  improv()
  yard()
  reset()
  document.addEventListener('visibilitychange', onHide)
  return () => {
    if (dead) return
    dead = true
    cancel()
    document.removeEventListener('visibilitychange', onHide)
    stage?.dispose()
    panel.remove()
  }
}
