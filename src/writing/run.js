import { cast, createStage } from './company.js'
import { uid } from './ledger.js'
import { marks, rankNames } from './inspirations.js'
import { scoreScene, yardReaction } from './draft.js'
import { airs, arrangement, music, musicLabel, phraseGuide, setGesture, spoken, tuneSelect } from './tunes.js'
import { partFor } from '../audio/tunes.js'
import { stageSound } from './stage-sound.js'

const gestures = {
  speak: ['Speech', ''],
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
.wl-run .r-caption {padding:.55rem 1rem; text-align:center; font-size:1.16rem; min-height:4.1em; display:grid; align-content:center; overflow-wrap:anywhere; max-height:9em; overflow:auto}
.wl-run .r-caption i{font-style:italic; color:var(--muted)}
.wl-run .r-caption span:last-child {white-space:pre-line}
.wl-run .r-caption .r-verse {display:block; color:var(--gold)}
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
.wl-run .r-meta {grid-column:4; display:flex; flex-wrap:wrap; gap:.4rem .75rem; align-items:center; font-size:.82rem; color:var(--muted)}
.wl-run .r-mark {display:inline-flex; align-items:center; gap:.25rem}
.wl-run .r-bard {color:var(--gold)}
.wl-run .r-yard[data-yard=laughed] {color:var(--gold)}
.wl-run .r-yard[data-yard=listened] {color:var(--ink); opacity:.8}
.wl-run .r-yard[data-yard=coughed] {color:#d47a6a}
.wl-run [data-preview],.wl-run [data-delete],.wl-run [data-alt] {border-color:transparent; background:transparent; color:var(--muted); font-size:1.12rem; padding:.2rem; min-width:2.1rem}
.wl-run [data-preview] {font-size:.83rem; color:var(--gold)}
.wl-run [data-alt] {font-size:1rem; color:var(--gold)}
@container(max-width:790px){
 .wl-run .r-desk {grid-template-columns:1fr; gap:.75rem}
 .wl-run .r-stage {aspect-ratio:1.58}
 .wl-run .r-cast {grid-template-columns:repeat(2,minmax(0,1fr)); gap:.65rem}
 .wl-run .r-notes {gap:.35rem}
 .wl-run .r-appeal {display:flex; gap:.25rem .5rem; align-items:baseline; flex-wrap:wrap}
 .wl-run .r-appeal strong {font-size:1.17rem}
 .wl-run .r-line {grid-template-columns:2.2rem minmax(0,1fr) minmax(0,1fr) auto; gap:.3rem}
 .wl-run textarea {grid-column:1/-1; grid-row:2}
 .wl-run .r-meta {grid-column:1/-1}
 .wl-run select {padding-inline:.3rem}
 .wl-run button,.wl-run select {min-height:44px}
}
@container(max-width:420px){
 .wl-run .r-controls {gap:.25rem;padding:.35rem}
 .wl-run .r-controls button {padding:.3rem .46rem}
 .wl-run .r-caption {font-size:1.03rem; padding:.5rem}
}
`

export function rehearse({ root, state, scene, play, collect, spend, change, edit, save, anotherScene }) {
  const panel = document.createElement('section')
  const known = airs(state.book)
  const choices = { ...gestures }
  if (known.length) for (const [id, name] of Object.entries(music)) choices[id] = [name, '']
  const sound = stageSound(play, scene)
  panel.className = 'wl-run'
  const friend = state.friends.includes('burbage')
  const role = (i) => scene.roles[i]?.name.trim() || (i ? 'Second player' : 'First player')
  const allowed = (p) => p.id !== 'burbage' || friend
  const player = (i) => cast.find((p) => p.id === scene.cast[i] && allowed(p)) || cast[i]
  const $ = (s) => panel.querySelector(s)
  const button = (key, label, disabled = false) =>
    `<button type="button" data-run="${key}" ${disabled ? 'disabled' : ''}>${label}</button>`
  panel.innerHTML = `<style>${style}</style>
    <div class="r-desk">
      <div>
        <div class="r-frame">
          <div class="r-stage"></div>
          <div class="r-caption" aria-live="polite" aria-atomic="true"></div>
          <div class="r-track"><span></span></div>
          <div class="r-controls">
            ${button('play', '▶ Play it')}${button('restart', 'Restart')}${button('next', 'Next ›')}${anotherScene ? button('another', '↻ Another scene') : ''}
            <small></small>
          </div>
        </div>
        <div class="r-business" aria-live="polite"></div>
      </div>
      <aside class="r-notes">
        <div class="r-label">The company</div>
        <div class="r-cast"></div>
        <small>${friend ? 'Burbage will join your company.' : 'Befriend Burbage in Visits to cast him.'}</small>
        <div class="r-appeal">
          <span class="r-label">Audience appeal</span>
          <strong></strong>
          <small class="r-basis"></small>
          <details class="r-rare" hidden><summary></summary><ul></ul></details>
        </div>
      </aside>
    </div>
    <div class="r-title"><h3>${known.length ? 'Words, gestures &amp; music' : 'Words &amp; gestures'}</h3><small>15 min per rehearsal</small></div>
    <div class="r-script"></div>
    ${button('add', '＋ Add line')}`
  root.replaceChildren(panel)
  let stage
  try {
    stage = createStage($('.r-stage'))
  } catch (err) {
    $('.r-stage').textContent = 'The 3D stage needs WebGL 2. You can still read the scene through.'
    console.warn('Stage unavailable', err)
  }
  const gesture = (line) => (Object.hasOwn(choices, line.gesture) ? line.gesture : 'speak')
  const track = $('.r-track span')
  const caption = $('.r-caption')
  const lines = scene.lines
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
        ${cast.map((p) => `<option value="${p.id}" ${allowed(p) ? '' : 'disabled'} ${pair[i] === p ? 'selected' : ''}>${p.name}${!allowed(p) ? ' · Locked' : ''}</option>`).join('')}
      </select>
      <small>${pair[i].skill} · ${Math.round(pair[i].rating * 100)}/100</small>
    </label>`,
      )
      .join('')
    appeal(pair)
  }
  let lastScore = null
  function appeal(pair = [player(0), player(1)]) {
    const sc = scoreScene(state.book, state.plays, play, scene, pair)
    lastScore = sc
    $('.r-appeal strong').innerHTML =
      `${sc.total}<small>/100 · ${sc.takes} ${sc.takes === 1 ? 'take' : 'takes'}</small>`
    $('.r-basis').textContent =
      `Ideas ${sc.ideas}/45 · Together ${sc.synergy}/15 · Cast ${sc.cast}/30 · Practice ${sc.practice}/10` +
      (sc.synergyNote ? ` · ${sc.synergyNote}.` : '.') +
      (pair.some((p) => p.id === 'burbage') ? ' Burbage draws a crowd.' : '')
    const details = $('.r-rare')
    details.hidden = !sc.items.length
    if (details.hidden) return
    details.querySelector('summary').textContent =
      'Ideas in this scene · +' + (sc.ideas + sc.synergy)
    details.querySelector('ul').innerHTML =
      sc.items
        .map(
          (item) =>
            `<li><b>+${item.points}</b>${marks[item.rank] ? marks[item.rank] + ' ' : ''}${esc(item.title)}
         <small>${esc(rankNames[item.rank])}${item.reused ? ' · half credit (used in an earlier scene)' : ''}</small>
       </li>`,
        )
        .join('') +
      (sc.synergy > 0 ? `<li><b>+${sc.synergy}</b>${esc(sc.synergyNote)}</li>` : '')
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
  function script() {
    const performed = takes() > 0
    $('.r-script').innerHTML =
      lines
        .map((line, i) => {
          const reaction = performed
            ? yardReaction(line, { book: state.book, play, sharedSubjects: lastScore?.sharedSubjects || [] })
            : ''
          const meta = [
            line.quoted ? '<span class="r-mark r-bard" title="Shakespeare’s own words">❖ Shakespeare</span>' : '',
            reaction ? `<span class="r-mark r-yard" data-yard="${reaction}">Yard ${reaction}</span>` : '',
          ]
            .filter(Boolean)
            .join('')
          return `<div class="r-line" data-row="${i}">
      <button type="button" data-preview="${i}" aria-label="Preview line ${i + 1}" title="Preview line ${i + 1}">▶</button>
      <select data-speaker="${i}" aria-label="Speaker for line ${i + 1}">${[0, 1].map((j) => `<option value="${j}" ${line.speaker === j ? 'selected' : ''}>${esc(role(j))}</option>`).join('')}</select>
      <select data-gesture="${i}" aria-label="Gesture for line ${i + 1}">${Object.entries(choices)
        .map(
          ([key, [label]]) =>
            `<option value="${key}" ${key === gesture(line) ? 'selected' : ''}>${label}</option>`,
        )
        .join('')}</select>
      <textarea rows="2" data-line="${i}" aria-label="Words or direction for line ${i + 1}" placeholder="${spoken(line) ? 'Write a line…' : 'Stage direction…'}">${esc(line.text)}</textarea>
      <div class="r-acts">
        ${line.alts?.length > 1 ? `<button type="button" data-alt="${i}" title="Try another wording" aria-label="Try another wording for line ${i + 1}">↻</button>` : ''}
        <button type="button" data-delete="${i}" title="Remove line" aria-label="Remove line ${i + 1}">×</button>
      </div>
      ${line.tune ? tuneSelect(line, i, known, esc) : ''}
      ${meta ? `<div class="r-meta">${meta}</div>` : ''}
    </div>`
        })
        .join('') || '<small>Add a line to start rehearsing.</small>'
    for (const row of panel.querySelectorAll('[data-row]')) {
      if (!pinned(row.dataset.row)) continue
      const tip = 'Unlock this cue in Lines to edit it.'
      row.title = tip
      for (const el of row.querySelectorAll('select,textarea,[data-delete],[data-alt]')) el.disabled = true
      const mark = row.querySelector('[data-delete]')
      mark.textContent = '◆'
      mark.title = tip
      mark.setAttribute('aria-label', tip)
    }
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
  function show(line) {
    const words = line.text.trim() || choices[gesture(line)][1] || '…'
    const label = [role(line.speaker), musicLabel(line)].filter(Boolean).join(' · ')
    const sung = line.gesture === 'song' && line.text.trim()
    verses = sung ? words.split(/\n+/) : []
    guide = sung ? phraseGuide(line.tune) : []
    if (verses.length !== guide.length) verses = []
    phrase = -1
    caption.innerHTML = `<span class="r-label">${esc(label)}</span><span>${sung ? '<span class="r-verse">' + esc(words) + '</span>' : line.tune && !line.text.trim() ? '♪' : spoken(line) ? '“' + esc(words) + '”' : '<i>' + esc(words) + '</i>'}</span>`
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
    stage?.cue(0, 'silent')
    track.style.transform = 'scaleX(0)'
    caption.innerHTML =
      '<span class="r-label">The Rose · Private rehearsal</span><span>' +
      esc(scene.action || scene.title || 'Ready for the first line.') +
      '</span>'
    controls()
  }
  function prop() {
    stage?.setSheet(
      /\b(?:sheet|libel|broadside)\b/i.test(scene.action + ' ' + lines.map((l) => l.text).join(' ')),
    )
  }
  function assign() {
    stage?.setCast([player(0).id, player(1).id])
    prop()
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
    const line = lines[i],
      g = gesture(line)
    elapsed = 0
    const part = line.tune && partFor(line.tune, arrangement(g))
    duration = part ? part.duration :
      g === 'speak'
        ? Math.min(16, 1.28 + line.text.trim().split(/\s+/).length * 0.295)
        : g === 'double'
          ? 2.2
          : 1.95
    stage?.pause(false)
    stage?.cue(line.speaker, g, duration, part?.pulse)
    sound.cue(line)
    show(line)
    track.style.transform = 'scaleX(' + index / lines.length + ')'
    if (preview) {
      mode = 'preview'
      controls()
      if (line.tune) frame = requestAnimationFrame(tick)
    } else {
      mode = 'playing'
      resume()
    }
  }
  function finish() {
    mode = 'finished'
    scene.takes = takes() + 1
    scene.improv = invention(scene)
    if (spend(15) || dead) return
    const pick = scene.improv
    stage?.cue(pick.speaker, pick.gesture)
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
    else if (index + 1 < lines.length) cue(index + 1)
    else finish()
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
      prop()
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
      case 'another':
        return anotherScene?.()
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
      reset()
      assign()
      edit()
    } else if (d.speaker !== undefined) {
      lines[+d.speaker].speaker = Number(value)
      appeal()
      edit()
      cue(+d.speaker, true)
    } else if (d.tune !== undefined) {
      lines[+d.tune].tune = value
      edit()
      cue(+d.tune, true)
    } else if (d.gesture !== undefined) {
      const line = lines[+d.gesture]
      const before = choices[gesture(line)][1]
      setGesture(line, value, known[0])
      if (!line.text.trim() || line.text === before) line.text = choices[value][1]
      script()
      $('[data-gesture="' + d.gesture + '"]').focus({ preventScroll: true })
      appeal()
      edit()
      cue(+d.gesture, true)
    } else if (d.line !== undefined) prop()
  })
  panel.addEventListener('input', (e) => {
    if (e.target.disabled || e.target.dataset.line === undefined) return
    const i = +e.target.dataset.line
    const line = lines[i]
    const wasQuoted = line.quoted
    line.text = e.target.value
    // Rewriting Shakespeare's exact wording clears the quotation badge while
    // keeping the idea's credit (`ideaId`) intact on the line.
    if (wasQuoted && !line.alts?.includes(line.text.trim())) {
      delete line.quoted
      const row = $('[data-row="' + i + '"]')
      row?.querySelector('.r-bard')?.remove()
    }
    appeal()
    if (index === i) show(line)
    edit()
  })
  assign()
  script()
  improv()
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
