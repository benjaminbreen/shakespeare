import { blankScene, numbers } from './ledger.js'

const esc = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
const state = new WeakMap()
const css = `
.wl-platt{--lit:color-mix(in srgb,var(--gold) 10%,transparent);font:1rem/1.32 var(--serif);color:var(--ink);
  min-height:100%;padding:clamp(12px,2.1vw,42px);background:radial-gradient(ellipse 80% 80% at 50% 0%,var(--lit),transparent),var(--bg)}
.wl-platt *{box-sizing:border-box}
.wl-platt :is(button,select,textarea){background:none;color:inherit;font:inherit;letter-spacing:normal;
  border:1px solid var(--rule);border-radius:3px;padding:.4rem .58rem;cursor:pointer}
.wl-platt button:hover,.wl-platt button[aria-pressed=true],.wl-platt button:focus-visible{background:var(--lit);color:var(--gold);border-color:var(--gold)}
.wl-platt :is(button,select,textarea):focus-visible{outline:2px solid var(--gold);outline-offset:2px}
.wl-platt .pl-kicker{font:600 .68rem/1.3 system-ui,sans-serif;text-transform:uppercase;letter-spacing:.16em;color:var(--gold)}
.wl-platt .pl-head{display:grid;grid-template-columns:1fr minmax(35%,2fr) 1fr;align-items:center;gap:1rem}
.wl-platt .pl-title{text-align:center;font:clamp(1.9rem,3.35vw,4.1rem)/1.07 var(--serif);margin:0;overflow-wrap:anywhere}
.wl-platt .pl-title span{display:block;font:italic clamp(.96rem,1.3vw,1.35rem)/1.3 var(--serif);color:var(--muted);margin-top:.4rem}
.wl-platt .pl-head>button{justify-self:end;color:var(--gold)}
.wl-platt .pl-stats{color:var(--muted);margin-top:.34rem;font-size:.96rem}
.wl-platt .pl-rail{display:flex;align-items:center;justify-content:center;gap:.64rem;color:var(--gold);margin:.85rem auto .44rem;max-width:64rem}
.wl-platt .pl-rail::before,.wl-platt .pl-rail::after{content:'';flex:1;height:3px;border-block:1px solid var(--rule)}
.wl-platt .pl-peg{display:block;width:13px;height:13px;box-shadow:0 0 0 1px var(--rule),inset 2px 3px 4px #0007;
  background:var(--bg);border:1px solid var(--gold)}
.wl-platt .pl-trace{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:.4rem;margin:1rem 0}
.wl-platt .pl-trace button{padding:.32rem .66rem;font-size:.94rem;overflow-wrap:anywhere;max-width:100%}
.wl-platt .pl-trace label{display:flex;align-items:center;gap:.5rem}
.wl-platt .pl-trace select{max-width:14rem;background-color:var(--panel)}
.wl-platt .pl-route{position:relative;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));height:54px;margin:.15rem 0 .55rem}
.wl-platt .pl-route svg{position:absolute;width:100%;height:100%;color:var(--gold);pointer-events:none}
.wl-platt .pl-route path{stroke:currentColor;stroke-width:1.5;fill:none;opacity:1}
.wl-platt .pl-route button{position:relative;align-self:start;border:0;color:var(--muted);padding:0;height:26px}
.wl-platt .pl-route span{display:inline-flex;gap:5px;background:var(--bg);border:1px solid var(--rule);border-radius:15px;
 height:26px;align-items:center;padding:0 11px;font:500 .75rem system-ui,sans-serif;font-variant-numeric:tabular-nums}
.wl-platt .pl-route span b{font:normal 1rem var(--serif)}
.wl-platt .pl-route .pl-enter span{color:var(--gold);border-color:var(--gold);box-shadow:0 0 12px var(--lit)}
.wl-platt .pl-route button:hover span{background:var(--gold);color:var(--bg)}
.wl-platt .pl-note{color:var(--muted);text-align:center;font-size:.9rem;margin:0 0 .3rem;overflow-wrap:anywhere}
@media (prefers-reduced-motion:no-preference){
 .wl-platt .pl-route path{animation:platt-trace .55s ease-out}
 @keyframes platt-trace{from{opacity:.22}}
}
@media(max-width:410px){.wl-platt .pl-route span{padding:0 5px;gap:3px}}
.wl-platt .pl-board{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));border-block:3px double var(--rule);background:var(--panel);
  box-shadow:0 9px 22px #0002;min-height:47dvh}
.wl-platt .pl-act{padding:clamp(.6rem,1.1vw,1.3rem);position:relative;min-width:0}
.wl-platt .pl-act+.pl-act{border-left:1px solid var(--rule)}
.wl-platt .pl-act.pl-match{background:linear-gradient(var(--lit),transparent 95%)}
.wl-platt .pl-heading{position:relative;text-align:center;padding:.45rem 0 .86rem;border-bottom:1px solid var(--rule)}
.wl-platt .pl-heading b{font:2rem/1 var(--serif);color:var(--gold);display:block;margin:.18rem 0}
.wl-platt .pl-heading::after{content:'';position:absolute;left:50%;bottom:-4px;background:var(--panel);border:1px solid var(--rule);width:6px;height:6px;transform:rotate(45deg) translate(-15%,15%)}
.wl-platt .pl-match .pl-heading::after{background:var(--gold);border-color:var(--gold);box-shadow:0 0 12px var(--gold)}
.wl-platt .pl-summary{width:100%;padding:.9rem .12rem;text-align:left;white-space:pre-wrap;text-wrap:pretty;border:1px solid transparent;
  max-height:13rem;overflow:auto;overflow-wrap:anywhere}
.wl-platt .pl-empty,.wl-platt .pl-byline{font:italic .95rem/1.27 var(--serif);color:var(--muted)}
.wl-platt textarea{width:100%;background:var(--bg);min-height:8rem;margin-top:.6rem;resize:vertical;cursor:text}
.wl-platt .pl-scene{padding:.6rem .1rem;border-block-start:1px solid var(--rule);position:relative;overflow-wrap:anywhere}
.wl-platt .pl-scene[draggable=true]{cursor:grab}
.wl-platt .pl-scene.pl-highlight{border-color:var(--gold);background:var(--lit);box-shadow:0 0 0 5px var(--lit)}
.wl-platt .pl-scene.pl-selected{outline:1px solid var(--gold);outline-offset:2px}
.wl-platt .pl-open{width:100%;text-align:left;border:0;padding:.15rem 0;overflow-wrap:anywhere;white-space:normal}
.wl-platt .pl-open strong{font:1.22rem/1.14 var(--serif);display:block;margin:.2rem 0 .45rem}
.wl-platt .pl-open .pl-byline{display:block}
.wl-platt .pl-open .pl-role{font-weight:bold;color:var(--gold)}
.wl-platt .pl-cue{display:block;font-size:.94rem;margin:.45rem 0;overflow-wrap:anywhere}
.wl-platt .pl-row{display:flex;flex-wrap:wrap;align-items:center;gap:.3rem;margin:.4rem 0}
.wl-platt .pl-row button{font-size:.88rem;padding:.27rem .44rem}
.wl-platt .pl-add{display:block;width:100%;margin:.5rem auto;color:var(--gold);border-style:dashed}
.wl-platt .pl-danger{color:var(--red)}
.wl-platt .pl-drop{display:block;color:var(--gold);width:100%;margin:.55rem 0;min-height:2.5rem;border:1px dashed var(--gold);background:var(--lit)}
.wl-platt .pl-act.pl-over{box-shadow:inset 0 0 0 2px var(--gold)}
.wl-platt .pl-scene.pl-before{box-shadow:0 -3px 0 var(--gold)}
.wl-platt .pl-foot{display:flex;justify-content:space-between;gap:1rem;color:var(--muted);font-size:.93rem;padding-top:.82rem}
@media(min-width:931px) and (max-height:825px){
 .wl-platt{padding:14px 2vw}
 .wl-platt .pl-title{font-size:clamp(1.7rem,2.5vw,2.25rem)}
 .wl-platt .pl-title span{font-size:1rem;margin-top:.12rem}
 .wl-platt .pl-rail{margin:.2rem auto;line-height:1}
 .wl-platt .pl-trace{margin:.45rem 0}
 .wl-platt .pl-act{padding:.65rem}
 .wl-platt .pl-heading{padding:.2rem 0 .55rem}
 .wl-platt .pl-heading b{font-size:1.7rem;margin:.12rem 0}
 .wl-platt .pl-summary{padding:.67rem .12rem}
 .wl-platt .pl-scene{padding:.4rem .1rem}
 .wl-platt .pl-row{margin:.3rem 0}
 .wl-platt .pl-route{margin-bottom:.2rem}
}
@media(max-width:930px){
 .wl-platt .pl-board{grid-template-columns:1fr}
 .wl-platt .pl-act{display:grid;grid-template-columns:3.4rem minmax(0,1fr);gap:.3rem .8rem;padding:1rem .65rem}
 .wl-platt .pl-act+.pl-act{border-left:0;border-top:3px double var(--rule)}
 .wl-platt .pl-heading{border:0;grid-column:1;grid-row:1;align-self:start}
 .wl-platt .pl-heading::after{bottom:0}
 .wl-platt .pl-act>div:not(.pl-heading),.wl-platt .pl-act>button{grid-column:2}
 .wl-platt .pl-summary{padding:.5rem .12rem}
 .wl-platt .pl-trace button,.wl-platt .pl-row button{min-height:38px}
 .wl-platt .pl-head{grid-template-columns:1fr auto;gap:.6rem}
 .wl-platt .pl-title{grid-column:1/-1;grid-row:2}
 .wl-platt .pl-head>button{font-size:.9rem}
 .wl-platt .pl-stats,.wl-platt .pl-foot{font-size:.85rem}
}
`

export function platt({ root, play, showScene, change, evidence, notify }) {
  if (!state.has(play)) state.set(play, { trace: '', drafts: new Map() })
  const view = state.get(play)
  const name = (s) => s.trim().toLowerCase()
  const players = new Map()
  const acts = play.acts
  let count = 0
  acts.forEach((act) =>
    act.scenes.forEach((scene) => {
      count++
      scene.roles.forEach((role) => {
        if (role.name.trim()) players.set(name(role.name), role.name.trim())
      })
    }),
  )
  if (!players.has(view.trace)) view.trace = ''
  const labels = [...players.keys()]
  const match = (s) => view.trace && s.roles.some((r) => name(r.name) === view.trace)
  let move = null,
    remove = null,
    drag = null
  // Plot entrances against the five acts. The trace is built from roles,
  // even in scenes where a player appears but says nothing.
  function route() {
    if (!view.trace) return ''
    const visits = acts.map((a) => a.scenes.filter(match).length)
    const high = Math.max(1, ...visits)
    const y = visits.map((n) => 40 - Math.round((n / high) * 26))
    let path = 'M 100 ' + y[0]
    for (let i = 1; i < y.length; i++) {
      const x = i * 200
      path += ' C ' + x + ' ' + y[i - 1] + ' ' + x + ' ' + y[i] + ' ' + (x + 100) + ' ' + y[i]
    }
    const stops = visits.map((n, i) => {
      const title = 'Act ' + numbers[i] + ' · ' + n + (n === 1 ? ' scene' : ' scenes')
      return `<button class="${n ? 'pl-enter' : ''}" data-jump="${i}" title="${title}" aria-label="${title}" style="top:${y[i] - 13}px">
        <span><b>${numbers[i]}</b> · ${n}</span></button>`
    })
    return `<div class="pl-note">Scenes with ${esc(players.get(view.trace))}</div><div class="pl-route">
       <svg viewBox="0 0 1000 54" preserveAspectRatio="none" aria-hidden="true">
         <path vector-effect="non-scaling-stroke" d="${path}"/>
       </svg>${stops.join('')}</div>`
  }
  const render = () => {
    const top = root.scrollTop
    const selector =
      labels.length > 6
        ? `<label><span class="pl-kicker">Trace a part</span><select><option value="-1">Company</option>${labels.map((k, i) => `<option value="${i}" ${view.trace === k ? 'selected' : ''}>${esc(players.get(k))}</option>`).join('')}</select></label>`
        : `<span class="pl-kicker">Trace a part</span>${['', ...labels].map((k, i) => `<button data-trace="${i - 1}" aria-pressed="${view.trace === k}">${esc(players.get(k) || 'Company')}</button>`).join('')}`
    root.innerHTML = `<div class="wl-platt"><style>${css}</style>
      <div class="pl-head">
       <div><div class="pl-kicker">Plot map</div>
         <div class="pl-stats">Five acts · ${count} scene${count === 1 ? '' : 's'} · ${players.size} part${players.size === 1 ? '' : 's'}</div></div>
       <h2 class="pl-title">${esc(play.title || 'Untitled play')}<span>${esc(play.theme || play.genre)}</span></h2>
       <button data-source>The original stage plan ↗</button>
      </div>
      <div class="pl-rail" aria-hidden="true">✧ <span class="pl-peg"></span> ✧</div>
      ${labels.length ? `<div class="pl-trace">${selector}</div>` : ''}
      ${route()}
      <div class="pl-board">${acts.map(column).join('')}</div>
      <div class="pl-foot"><span>${move ? 'Pick a new position for the scene.' : 'Select an act outline to edit it. Open a scene to write its lines.'}</span>
      <span>${move ? '' : 'Scene changes take 10 minutes. Drag or use Move.'}</span></div>
    </div>`
    root.scrollTop = top
    const panel = root.querySelector('.wl-platt')
    panel.addEventListener('click', click)
    panel.addEventListener('input', (e) => {
      if (e.target.matches('textarea')) view.drafts.set(Number(e.target.dataset.draft), e.target.value)
    })
    panel.addEventListener('change', (e) => {
      if (e.target.matches('select')) trace(Number(e.target.value))
    })
    panel.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && (move || remove || e.target.matches('textarea'))) {
        e.stopPropagation()
        if (e.target.matches('textarea')) view.drafts.delete(Number(e.target.dataset.draft))
        move = remove = null
        render()
      }
    })
    panel.addEventListener('dragstart', (e) => {
      const card = e.target.closest('.pl-scene')
      if (!card) return
      drag = coords(card)
      e.dataTransfer.effectAllowed = 'move'
      e.dataTransfer.setData('text/plain', card.querySelector('strong').textContent)
    })
    const clear = () =>
      panel
        .querySelectorAll('.pl-before,.pl-over')
        .forEach((el) => el.classList.remove('pl-before', 'pl-over'))
    panel.addEventListener('dragover', (e) => {
      const target = e.target.closest('.pl-act')
      if (!drag || !target) return
      e.preventDefault()
      e.dataTransfer.dropEffect = 'move'
      clear()
      target.classList.add('pl-over')
      e.target.closest('.pl-scene')?.classList.add('pl-before')
    })
    panel.addEventListener('dragend', () => {
      clear()
      drag = null
    })
    panel.addEventListener('drop', (e) => {
      const target = e.target.closest('.pl-act')
      if (!drag || !target) return
      e.preventDefault()
      clear()
      const i = Number(target.dataset.act)
      const j = Number(e.target.closest('.pl-scene')?.dataset.scene ?? acts[i].scenes.length)
      transfer(drag, i, j)
      drag = null
    })
  }
  function slot(i, j) {
    if (!move || (move.i === i && (move.j === j || move.j + 1 === j))) return ''
    const position = move.i === i && move.j < j ? j : j + 1
    return `<button data-slot="${j}" class="pl-drop">Move here · ${numbers[i]}.${position}</button>`
  }
  function column(act, i) {
    const locked = play.locks?.includes('act' + (i + 1))
    const editing = !locked && view.drafts.has(i)
    return `<div class="pl-act ${act.scenes.some(match) ? 'pl-match' : ''}" data-act="${i}">
      <div class="pl-heading"><span class="pl-kicker">Act</span><b>${numbers[i]}</b></div>
      ${
        editing
          ? `<div><textarea data-draft="${i}" aria-label="Act ${numbers[i]} outline">${esc(view.drafts.get(i))}</textarea>
       <div class="pl-row"><button data-save>Set act · 10 min</button><button data-cancel>Cancel</button></div></div>`
          : `<button class="pl-summary" ${locked ? 'disabled title="Unpin this outline in Plot"' : ''} data-outline aria-label="Edit act ${numbers[i]} outline">${esc(act.text) || '<span class="pl-empty">Sketch this act…</span>'}</button>`
      }
      ${act.scenes.map((s, j) => slot(i, j) + card(s, i, j)).join('')}${slot(i, act.scenes.length)}
      ${move ? '' : '<button class="pl-add" data-add>＋ Scene</button>'}
    </div>`
  }
  function card(scene, i, j) {
    const selected = move?.i === i && move.j === j
    const deleting = remove?.i === i && remove.j === j
    const names = scene.roles
      .map((r) => r.name.trim())
      .filter(Boolean)
      .map((n) => (name(n) === view.trace ? `<span class="pl-role">${esc(n)}</span>` : esc(n)))
    return `<div draggable="${!move && !remove}" data-scene="${j}" class="pl-scene ${match(scene) ? 'pl-highlight' : ''} ${selected ? 'pl-selected' : ''}">
      <button class="pl-open" data-open><span class="pl-kicker">Scene ${j + 1}</span>
       <strong>${esc(scene.title || 'Untitled scene')}</strong>
       ${names.length ? `<span class="pl-byline">Enter ${names.join(' · ')}</span>` : ''}
       ${scene.action ? `<span class="pl-cue">${esc(scene.action)}</span>` : ''}
      </button>
      <div class="pl-row">${
        deleting
          ? '<span>Remove this scene and its lines?</span><button class="pl-danger" data-confirm>Remove</button><button data-cancel>Keep</button>'
          : selected
            ? '<button data-cancel>Cancel move</button>'
            : move
              ? ''
              : '<button data-move>Move</button><button data-remove>Remove</button>'
      }
      </div>
    </div>`
  }
  function coords(el) {
    return { i: Number(el.closest('.pl-act').dataset.act), j: Number(el.closest('.pl-scene')?.dataset.scene) }
  }
  function transfer(from, i, j) {
    if (from.i === i && j > from.j) j--
    if (from.i === i && j === from.j) return
    change(() => {
      const [scene] = acts[from.i].scenes.splice(from.j, 1)
      acts[i].scenes.splice(j, 0, scene)
    })
    notify?.('Scene moved to Act ' + numbers[i])
  }
  function trace(index) {
    view.trace = labels[index] || ''
    render()
    root.querySelector(`[data-trace="${index}"],.pl-trace select`)?.focus({ preventScroll: true })
  }
  function click(e) {
    const button = e.target.closest('button')
    if (!button) return
    const d = button.dataset
    if ('jump' in d) {
      const column = root.querySelector(`[data-act="${d.jump}"]`)
      const stop =
        column.querySelector('.pl-highlight [data-open], [data-draft]') ||
        column.querySelector('[data-outline]')
      stop?.focus({ preventScroll: true })
      column.scrollIntoView({ block: 'nearest' })
      return
    }
    if ('source' in d) return evidence('platt')
    if ('trace' in d) return trace(Number(d.trace))
    const { i, j } = coords(button)
    const act = acts[i]
    if ('open' in d) return showScene(i, j)
    if ('slot' in d && move) return transfer(move, i, Number(d.slot))
    if ('add' in d)
      return change(() => {
        act.scenes.push(blankScene())
      })
    if ('confirm' in d && play.locks?.some((k) => k.startsWith(act.scenes[j].id + '-')))
      return notify?.('Unpin this scene’s fields before removing it.')
    if ('confirm' in d)
      return change(() => {
        act.scenes.splice(j, 1)
      })
    if ('save' in d) {
      const text = view.drafts.get(i)
      view.drafts.delete(i)
      if (text !== act.text)
        return change(() => {
          act.text = text
        })
    }
    if ('outline' in d) view.drafts.set(i, act.text)
    if ('cancel' in d && !move && !remove) view.drafts.delete(i)
    move = 'move' in d ? { i, j } : null
    remove = 'remove' in d ? { i, j } : null
    render()
    if ('outline' in d) root.querySelector(`[data-draft="${i}"]`)?.focus()
    if (move) root.querySelector('.pl-selected button[data-cancel]')?.focus({ preventScroll: true })
    if (remove) root.querySelector('[data-confirm]')?.focus({ preventScroll: true })
  }
  render()
}
