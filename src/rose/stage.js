// Opens the Rose over whatever page is already showing, and closes it again.
//
//   const rose = openRose(host)
//   rose.left     a promise that resolves when the player chooses to leave
//   rose.state()  a snapshot of the visit, for the checks in tests/
//   rose.close()  stops the Rose and removes every trace of it
//
// host is how the Rose talks to whoever opened it. Every part is optional.
//
//   leave()   the player chose to return to Bankside. The Rose does not
//             close itself: the page navigates away, the game calls close().
//   back      the address the Return link shows, where leaving is a change
//             of page. The link always calls leave() when pressed.
//   figure    Will's appearance, as unpack() or castFromLink() in people.js
//             return it. Without one the Rose reads #fit= or #cast= from
//             the address, as the page always has.
//   clock     an object whose period() gives 0 morning, 1 evening or 2
//             night. The Rose starts in daylight, low sun or cloud cover to
//             match, and its own lighting button still cycles from there.
//             Without one it starts in daylight.
//
// The Rose keeps nothing in browser storage, so it takes no store.
//
// While it is open the Rose owns the keyboard and pointer. It catches keys
// on window in the capture phase and stops them, and stops pointer, wheel
// and touch events at its own element, so the page beneath does not see
// them. The opener must still:
//   - pause its own loop and sounds until close(), since the Rose draws
//     every frame on its own canvas;
//   - forget any keys it holds as down when the Rose opens. Their keyup
//     goes to the Rose and never reaches it;
//   - not rely on its own window capture listeners for keys during the
//     visit, as those still run first;
//   - optionally mark its own interface inert, so Tab cannot reach it.
//
// The Rose sits in an open shadow root on a <rose-stage> element at the end
// of the body, so its styles and ids never meet the page's. Fonts are the
// one thing shared: @font-face has no effect inside a shadow root, so the
// Rose adds its three faces to the document unless the page already has
// families of those names.
import css from './rose.css?raw'
import { markup } from './markup.js'
import { theatre } from './theatre.js'
import { art } from './art.js'
import { castFromLink, unpack } from '../people.js'

const faces = [
  ['Fell', 'im-fell-english.woff2'],
  ['Archivo', 'archivo-latin-standard-normal.woff2'],
  ['Quill', 'cormorant-latin-500-italic.woff2', 'font-style: italic;'],
]

function fonts() {
  const known = new Set([...document.fonts].map((f) => f.family.replace(/["']/g, '')))
  const missing = faces.filter(([family]) => !known.has(family))
  if (!missing.length) return
  const style = document.createElement('style')
  style.textContent = missing
    .map(([family, file, more = '']) => '@font-face{font-family:' + family + ';src:url("' + art(file) + '");' + more + '}')
    .join('')
  document.head.append(style)
}

const fromLink = (hash) => unpack(hash) || castFromLink(hash)?.find((x) => x.kind === 'will')

// Pointer input that reaches the Rose's element stops there.
const pointer = [
  'pointerdown',
  'pointermove',
  'pointerup',
  'pointercancel',
  'mousedown',
  'mousemove',
  'mouseup',
  'click',
  'dblclick',
  'contextmenu',
  'wheel',
  'touchstart',
  'touchmove',
  'touchend',
]

export function openRose(host = {}) {
  fonts()
  const box = document.createElement('rose-stage'),
    root = box.attachShadow({ mode: 'open' }),
    ending = new AbortController(),
    { signal } = ending
  root.innerHTML =
    '<style>' + css.replace(/\/art\/([\w.-]+)/g, (_, name) => art(name)) + '</style>' + markup
  for (const type of pointer) box.addEventListener(type, (e) => e.stopPropagation(), { signal, passive: true })
  document.body.append(box)
  document.activeElement?.blur?.()
  let leave
  const left = new Promise((resolve) => (leave = resolve))
  const rose = theatre(root, {
    figure: host.figure ?? fromLink(location.hash),
    light: host.clock?.period() ?? 0,
    back: host.back,
    leave: () => {
      leave()
      host.leave?.()
    },
    signal,
  })
  let open = true
  return {
    left,
    state: rose.state,
    close() {
      if (!open) return
      open = false
      ending.abort()
      rose.dispose()
      box.remove()
    },
  }
}
