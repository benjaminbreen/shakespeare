// The game is built as it opens, and building it takes seconds. Run all at
// once it froze the page, so it is written as one generator and driven in
// short slices with a break between them, in which the page can draw and
// answer. A step may yield a promise, to wait for work that goes on
// elsewhere, such as the graphics driver building shaders.
import { finishBuild } from '../world/build.js'

// A check steps time by hand and expects the game to be there when the page
// has loaded, so it builds in one piece, as before. `slices` in the address
// asks a check for the sliced load.
const address = typeof location === 'undefined' ? new URLSearchParams() : new URLSearchParams(location.search)
export const atOnce = address.has('check') && !address.has('slices')
// The longest a slice may run before it yields, milliseconds.
const budget = 24

const channel = new MessageChannel()
// A timer of no delay is held back four milliseconds or more, and a second
// or more in a hidden tab. A message is not.
function pause() {
  return new Promise((done) => {
    channel.port1.onmessage = done
    channel.port2.postMessage(0)
  })
}

// The longest single step, and the slices taken, for the checks.
export const loading = { longest: 0, slices: 0, ms: 0, long: [] }

async function sliced(job, between) {
  const began = performance.now()
  let since = began, last = began, value
  for (let n = 0; ; n++) {
    const step = job.next(value)
    const now = performance.now()
    if (now - last > loading.longest) loading.longest = now - last
    if (now - last > 40) loading.long.push([n, Math.round(now - last)])
    if (step.done) {
      loading.ms = now - began
      loading.done = true
      return step.value
    }
    value = undefined
    if (typeof step.value?.then === 'function') value = await step.value
    else if (now - since > budget) await pause()
    else {
      last = now
      continue
    }
    between?.()
    loading.slices++
    since = last = performance.now()
  }
}

// Is the game being built in slices, before its first frame? What the first
// frame can do without may then be left for later.
export const opening = () => !!loading.slices && !loading.done

// Such work, a generator each. It is done while the title is up and nothing
// behind it moves, and what is left then goes on a little in each frame of play.
// `about` names it for hasten(), which does it at once: what is out of sight
// from most places is in full view from a few.
const jobs = []
export const later = (make, about = '') => void jobs.push({ work: make(), about })
export function* hasten(about) {
  for (let i; (i = jobs.findIndex((q) => q.about === about)) >= 0; ) yield* jobs.splice(i, 1)[0].work
}
export function catchUp(ms) {
  const until = performance.now() + ms
  while (jobs.length && performance.now() < until) if (jobs[0].work.next().done) jobs.shift()
}

// `between` is called in each break.
export function drive(job, between) {
  if (atOnce) return finishBuild(job)
  window.loading = loading
  // An error part way reaches the page's own handler, which says so.
  sliced(job, between).catch((error) => setTimeout(() => { throw error }))
}
