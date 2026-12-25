import { accept, brief } from './revise.js'
import { heardBack, landed } from './talk.js'

// A model can be asked only through the development server, which keeps the
// keys (scripts/muse.mjs). In a published copy nothing is ever asked: every
// scene is written by draft.js alone, and people say only what is written for
// them.

const choice = 'sit-scene-writer'
let found

export function writers() {
  if (!import.meta.env.DEV || /[?&]check\b/.test(location.search)) return Promise.resolve([])
  return (found ??= fetch('/muse')
    .then((r) => (r.ok ? r.json() : {}))
    .then((data) => (Array.isArray(data.models) ? data.models : []))
    .catch(() => []))
}

export function writer(list) {
  let id
  try {
    id = localStorage.getItem(choice)
  } catch {}
  return id === 'none' ? null : list.find((w) => w.id === id) || list[0] || null
}
export function chooseWriter(id) {
  try {
    localStorage.setItem(choice, id)
  } catch {}
}

// The lines between the beginning and the end, written again. If the reply is
// late or breaks a rule, `why` says so and the scene stands as it was.
export async function improve({ play, scene, ends }, ideas, who, signal) {
  const limit = AbortSignal.any([signal, AbortSignal.timeout(75000)])
  try {
    const r = await fetch('/muse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: who.id, scene: brief(play, scene, ideas, ends) }),
      signal: limit,
    })
    const data = await r.json()
    if (!r.ok) return { why: data.error }
    const got = accept(data.text, scene, ideas, ends)
    if (got.scene) got.scene.by = data.model
    return got
  } catch (e) {
    return { why: signal.aborted ? 'stopped' : e.name === 'TimeoutError' ? 'too slow' : e.message }
  }
}

// What somebody says back to words of the player's own, and how those words
// left them, or '' if nothing came in time. `talk` is who they are and what has been said (src/game/speaking.js).
export async function answerTo(talk, who, signal) {
  try {
    const r = await fetch('/muse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: who.id, talk }),
      signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]),
    })
    const data = await r.json()
    if (!r.ok) throw Error(data.error)
    const says = heardBack(data.text)
    return says && { says, ...landed(data.text) }
  } catch (e) {
    if (!signal.aborted) console.info('No answer: ' + e.message)
    return ''
  }
}
