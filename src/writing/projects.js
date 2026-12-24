import { initial, numbers } from './ledger.js'
import { engraving } from './cuts.js'

export const choices = [['title'], ['genre'], ['setting'], ['theme', 'conflict']]
export const steps = ['Title', 'Genre', 'Setting', 'Conflict']
const descriptions = {
  Comedy: 'A tangle of errors, a reckoning, a reunion.',
  Tragedy: 'A choice that cannot be undone.',
  History: 'A struggle over power and succession.',
  Pastoral: 'Love and disguise away from court.',
  Tragicomedy: 'A turn from danger to good fortune.',
  Interlude: 'A short encounter of competing voices.',
  'Revenge tragedy': 'An old injury calls for blood.',
  'Free invention': 'A form of your own.',
}
export const hasLines = (q) => !!q?.lines.some((l) => l.tune || l.text.trim())
// One fifth for the four choices, then sixteen points per act. Additional
// scenes and repeated rehearsals cannot make up for an empty act.
export function draftProgress(play) {
  let points = play.confirmed * 5
  for (const act of play.acts) {
    if (act.text.trim()) points += 4
    if (act.scenes.some((scene) => scene.action.trim())) points += 4
    if (act.scenes.some(hasLines)) points += 8
  }
  return points / 100
}
export const canWrite = (q) =>
  hasLines(q) ||
  !!(
    q?.action.trim() &&
    q.roles.some((r) => r.name.trim() && !['First player', 'Second player'].includes(r.name.trim()))
  )
export function unused(p) {
  return (
    !p.confirmed &&
    !p.sources.length &&
    !p.locks.length &&
    !p.acts.some((a) => a.scenes.length || a.text) &&
    choices.flat().every((k) => !p[k] && !p.edits[k])
  )
}
export const displayTitle = (p) => p.title.trim() || p.edits.title?.trim() || 'Untitled play'
export const pending = (p, k) => p.edits[k] ?? p[k]
export const valid = (p, step) => choices[step].every((k) => pending(p, k).trim())
export const changed = (p, step) => choices[step].some((k) => p[k] !== pending(p, k).trim())
export const playwrightViews = ['plot', 'scene', 'lines', 'platt', 'rehearse']
export function permitted(view, p, q) {
  if (!playwrightViews.includes(view)) return view
  if (view === 'rehearse' && hasLines(q)) return view
  if (p.confirmed < 4) return 'setup'
  if (['lines', 'rehearse'].includes(view) && !canWrite(q)) return 'scene'
  if (view === 'rehearse' && !hasLines(q)) return 'lines'
  return view
}
const signature = (p) =>
  JSON.stringify([p.title, p.genre, p.setting, p.theme, p.conflict, p.acts], (key, v) =>
    key === 'id' ? undefined : v,
  )
const sample = signature(initial().plays[0])
export const isExample = (p) =>
  !p.sources.length &&
  !p.locks.length &&
  !Object.keys(p.edits).length &&
  p.title === 'The Clean Sheet' &&
  signature(p) === sample
export const portrait = '<video muted loop playsinline aria-label="Will writing at his desk"></video>'
function status(p) {
  const cursor = p.cursor
  if (p.confirmed < 4 || cursor?.view === 'setup') return steps[cursor?.step ?? p.confirmed]
  const area = { scene: 'Scenes', lines: 'Lines', platt: 'Plot map', rehearse: 'Rehearsal' }[cursor?.view]
  if (!area) return 'Five acts'
  return (
    area +
    ' · Act ' +
    numbers[cursor.act] +
    (p.acts[cursor.act].scenes[cursor.scene] ? ' · Scene ' + (cursor.scene + 1) : '')
  )
}
export function playsPage({ s, esc, button, inspiration }) {
  const rows = s.plays.map((p, i) => ({ p, i })).filter(({ p }) => !unused(p))
  const drafts = rows
    .filter(({ p }) => !isExample(p))
    .sort((a, b) => Number(b.i === s.project) - Number(a.i === s.project) || b.i - a.i)
  const samples = rows.filter(({ p }) => isExample(p))
  return `<div class="plays-cover">${portrait}</div>
 <section class="plays-home">
 <div class="plays-list">
 <h1><i>The</i> Muse</h1>
 ${inspiration ? `<p class="carry">With ${esc(inspiration.title)}</p>` : ''}
 ${s.book.length ? button('pickScene', engraving('quill') + '<span>Write a scene<em>From up to three ideas</em></span><b>›</b>', 'resume-play') : ''}
 ${button('newPlay', engraving('quill') + '<span>New play</span><b>＋</b>', 'new-play')}
 ${drafts.length ? '<h2>Continue writing</h2>' : !inspiration ? '<p>Begin with a working title. Your drafts will be saved here.</p>' : ''}
 ${drafts.map(({ p, i }) => button('resume:' + i, `<span>${esc(displayTitle(p))}<em>${esc([p.genre, status(p)].filter(Boolean).join(' · '))}</em></span><b>›</b>`, 'resume-play')).join('')}
 ${samples.map(({ p, i }) => button('resume:' + i, 'Open example · <i>' + esc(p.title) + '</i> ↗', 'example-play link')).join('')}
 </div></section>`
}
export function rail(p, step, button) {
  return `<div class="choice-rail" aria-label="Play choices">${steps.map((name, i) => button('step:' + i, `<i>${numbers[i]}.</i> ${name}`, '', i === step ? 'aria-current="step"' : i > p.confirmed ? 'disabled' : '')).join('')}</div>`
}
export function genreOptions(list, chosen, locked, esc) {
  return `<div class="genre-options" role="group" aria-label="Genre">${list.map((g) => `<button data-do="genre" data-genre="${esc(g)}" aria-pressed="${chosen === g}" ${locked ? 'disabled' : ''}><span>${esc(g)}</span><i>${esc(descriptions[g])}</i><b aria-hidden="true">${chosen === g ? '✓' : ''}</b></button>`).join('')}</div>`
}
