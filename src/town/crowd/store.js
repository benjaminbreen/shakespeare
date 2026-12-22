// The one stock of clothes and movements for every crowd in the game. It is
// made once, in a worker, begun as soon as a place asks for it. Where a
// worker cannot be had (the checks run in Node) the same work is done here
// in slices of a few milliseconds.
import * as T from 'three'

export const stock = { ready: false }
let begun = false, steps = null
const waiting = []

function open(s) {
  const geometry = new T.InstancedBufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(s.position, 3))
  geometry.setAttribute('normal', new T.BufferAttribute(s.normal, 4, true))
  geometry.setAttribute('bone', new T.BufferAttribute(s.bone, 4))
  geometry.setAttribute('paint', new T.BufferAttribute(s.paint, 4))
  geometry.setAttribute('stuff', new T.BufferAttribute(s.stuff, 4, true))
  geometry.setIndex(new T.BufferAttribute(s.index, 1))
  // Three binds it all and draws nothing; draw.js then draws the pieces.
  geometry.instanceCount = 0
  geometry.boundingSphere = new T.Sphere(new T.Vector3(), Infinity)
  const { width, height, data } = s.table
  const moves = new T.DataTexture(data, width, height, T.RGBAFormat, T.HalfFloatType)
  moves.minFilter = moves.magFilter = T.LinearFilter
  moves.needsUpdate = true
  const names = Object.keys(s.pieces)
  Object.assign(stock, s, {
    ready: true, geometry, moves, names,
    number: Object.fromEntries(names.map((name, i) => [name, i])),
    ranges: names.map((name) => s.pieces[name]),
  })
  for (const f of waiting.splice(0)) f(stock)
}
async function here() {
  const { pack } = await import('./pack.js')
  steps = pack()
}
export function begin() {
  if (begun) return
  begun = true
  if (typeof Worker === 'undefined' || typeof document === 'undefined') return void here()
  // The single-file page carries the worker's text (portable.mjs).
  const text = window.crowdWorker
  if (!text && location.protocol === 'file:') return void here()
  try {
    const worker = text
      ? new Worker(URL.createObjectURL(new Blob([text], { type: 'text/javascript' })))
      : new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }) => {
      open(data)
      worker.terminate()
    }
    worker.onerror = (e) => {
      e.preventDefault?.()
      worker.terminate()
      if (!stock.ready) here()
    }
  } catch {
    here()
  }
}
// Give the work a few milliseconds, if it is being done here.
export function work(ms) {
  if (!steps) return
  const until = performance.now() + ms
  do {
    const step = steps.next()
    if (!step.done) continue
    steps = null
    open(step.value)
    return
  } while (performance.now() < until)
}
export const whenReady = () => (stock.ready ? Promise.resolve(stock) : new Promise((done) => {
  waiting.push(done)
  begin()
}))
// For checks and tools: finish now.
export async function finish() {
  if (!begun) begin()
  while (!stock.ready) {
    work(50)
    await new Promise((done) => setTimeout(done, 0))
  }
  return stock
}
