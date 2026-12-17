import * as T from 'three'
import { texture } from '../places/craft.js'
import { records } from '../cheap/tales.js'
import { distance } from '../cheap/course.js'

const first = 'Even as the sun with purple-colour’d face'
const second = 'Had ta’en his last leave of the weeping morn,'
records.firstLines = [
  'A sheet of verse',
  'Venus and Adonis · opening lines',
  'The first two lines follow a modern edition. The loose sheet, the reader and his mistakes are invented. The first edition appeared in 1593. This journey between two bookshops does not identify a printing house.',
  'https://www.gutenberg.org/files/1045/1045-h/1045-h.htm',
]

// Each gust turns the leaf first on its leading edge, then its spine.
// Four little hops slow the fall. When at rest only the loose corner lifts.
export function looseSheet(group, world, book, ui, effect) {
  const { say, display, close } = ui
  const { sim, will } = world
  const peter = sim.byName.Peter
  const state = (peter.memory.sheet ??= { id: 'sheet.venus', status: 'loose', since: null, side: -1 })
  const page = texture(460, 600, (g, w, h) => {
    g.fillStyle = '#ffeec0'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#3a1f0d'
    g.textAlign = 'center'
    g.font = 'bold 44px Georgia,serif'
    g.fillText('V E N V S', 230, 73)
    g.font = 'italic 30px Georgia,serif'
    g.fillText('and Adonis', 230, 116)
    g.fillRect(54, 136, 352, 2)
    g.font = '19px Georgia,serif'
    g.fillText(first, 230, 193)
    g.fillText(second, 230, 224)
    for (let k = 0; k < 10; k++)
      for (let x = k % 6 > 3 ? 98 : 45; x < 395; x += 7)
        g.fillRect(x, 260 + k * 19 + Math.sin(x) * 2, 5, 6 + Math.sin(x + k) * 4)
    g.font = 'italic 38px Georgia,serif'
    for (let i = 0; i < 6; i++)
      g.fillText('Peter', 95 + (i % 3) * 134, 506 + Math.floor(i / 3) * 49 - 6 * Math.sin(i))
  })
  const geo = new T.PlaneGeometry(0.342, 0.457, 9, 13)
  const sheet = new T.Mesh(
    geo,
    new T.MeshPhongMaterial({ map: page, side: T.DoubleSide, emissive: 0x281508 }),
  )
  sheet.castShadow = true
  const pos = geo.attributes.position
  group.add(sheet)
  function update() {
    const now = sim.clock
    sheet.visible = state.status === 'loose'
    if (!sheet.visible) return
    if (state.since == null && will.z < -19 && will.z > -33 && Math.abs(will.x) < 8) {
      state.since = now
      state.side = will.x > 1 ? 1 : -1
      effect('paper', { x: 0.26, z: -28.8 })
      say('A sheet of verse! Catch it before it lands in the gutter.')
    }
    const age = state.since == null ? -1 : now - state.since
    const f = Math.min(1, Math.max(0, age / 5.85))
    const flying = age >= 0 && f < 1
    const a = 4 * Math.PI * f
    const lift = flying ? (1 - f) ** 0.62 : 0
    const y = 0.034 + lift * (0.494 + Math.abs(Math.sin(a)) * 0.98 + 0.53 * (1 - f))
    const drift = state.side * (0.26 + 4.13 * f + 1.35 * lift * Math.sin(a * 1.6))
    sheet.position.set(drift, y, -28.8 - 10.65 * f + 0.54 * lift * Math.sin(a * 2))
    sheet.rotation.set(
      -Math.PI * 0.5 + lift * (0.53 + Math.sin(a * 2.5) * 0.83),
      lift * 0.74 * Math.cos(a * 2),
      0.35 + f * 12.56,
    )
    if (distance(will, sheet.position) > 22) return
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        v = pos.getY(i)
      pos.setZ(
        i,
        0.014 * Math.sin((v + x) * 13) +
          lift * 0.06 * Math.sin(11 * now + 14 * v + 3 * x) +
          Math.max(0, v + 0.6 * x - 0.13) ** 2 * (1 + 0.7 * Math.sin(5 * now)),
      )
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
  }
  function read() {
    display(
      'evidence',
      'A loose sheet · lines 1–2',
      'Venus <i>and</i> Adonis',
      '<blockquote class="heir">' +
        first +
        '<br>' +
        second +
        '</blockquote><p>Someone has crossed out <i>purple</i> and written <i>plum</i>. At the foot of the page a hand has tried the name Peter six times over.</p><p class="aside">The opening couplet uses modern spelling. The sheet and its annotations are imagined.</p>',
      [
        [
          'Pocket it and find Peter',
          () => {
            state.status = 'carry'
            sheet.visible = false
            book.save(
              { name: 'Venus and Adonis', title: 'Opening lines' },
              { line: first + ' / ' + second, source: 'firstLines' },
            )
            close()
            say('Find Peter, a scholar with books in Paul’s Churchyard.')
          },
        ],
        [
          'Let it go',
          () => {
            close()
            if (state.since === null) state.since = sim.clock
          },
        ],
      ],
    )
  }
  function near() {
    if (state.status !== 'loose' || distance(will, sheet.position) > 2.46) return null
    const airborne = sheet.position.y > 0.09
    return [airborne ? 'Catch the sheet' : 'Pick up a sheet of verse', read]
  }
  function returnPage(s, speak) {
    state.status = 'returned'
    s.memory.favour += 2
    speak(
      s,
      'Plum is better, sir. I can taste a plum. I never tasted purple.',
      [
        [
          'Remember the taste of a plum',
          () => {
            close()
            effect('pen', will)
            say('Peter’s reply is in your street book.')
          },
        ],
      ],
      'firstLines',
    )
  }
  function target() {
    if (state.status === 'carry' && !peter.away) return peter
    if (state.status === 'loose' && state.since != null && distance(will, sheet.position) < 13)
      return sheet.position
  }
  return { state, update, near, target, returnPage, position: sheet.position, peter }
}
