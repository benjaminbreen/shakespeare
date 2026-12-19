// The view follows the actual hands. Will must get close enough to see
// them. A glimpse costs no paper and does not take the object from its owner.
import { MathUtils, Vector3 } from 'three'
const { lerp } = MathUtils

const moments = {
  seal: [
    'A messenger’s purse',
    'He feels for the corner of a letter.',
    'A crescent in red wax. Both horns point to the right. He has drawn the letter out to read the direction again.',
    'Keep the mark',
  ],
  signet: [
    'The clerk’s hand',
    'His finger comes down on the fold.',
    'A crescent cut into the stone, its horns to the left. In wax they would turn the other way.',
    'Remember the ring',
  ],
  petition: [
    'A folded paper',
    'A corner of the sheet shows above the leather.',
    'He draws out his paper by one corner. A tongue of the paper itself passes through two slits to hold it shut.',
    'Keep the gesture',
  ],
  wine: [
    'A standing cup',
    'Red wine in a silver cup. A ring taps against the bowl.',
    'The cup goes up. The eyes stay on the company over the rim.',
    'Keep the gesture',
  ],
}

export function observations(game, state, store, work) {
  const { display, close, say } = game
  const eye = new Vector3(),
    aim = new Vector3()
  function present(g, frame, seen) {
    const m = frame.watch,
      kind = m.business.kind
    const [title, before, text, button] = moments[kind]
    const choices = []
    const marks = (state.marks ??= {})
    const key = kind === 'seal' || kind === 'signet' ? kind : kind + '-' + m.card.id
    if (seen && !marks[key])
      choices.push([
        button,
        () => {
          marks[key] = true
          g.writing.houseEntry({
            id: 'house-hands-' + key,
            kind: 'gesture',
            text,
            witness: m.name,
            title: title + ' · ' + m.name,
            place: 'Windsor',
            tags: ['court', kind],
            rarity: kind === 'seal' || kind === 'signet' ? 'rare' : 'common',
            source: 'An imagined gesture at Windsor',
          })
          store()
          present(g, frame, true)
        },
      ])
    if (seen && kind === 'signet' && marks.seal && !state.moon) {
      choices.push([
        'Mention the wax on Finch’s letter',
        () => {
          g.focus = m
          display(
            'speech',
            m.trade,
            m.name,
            '<p>“You saw my moon? Then you saw no name. Let us keep it so. If you have business in the gallery, watch the man at the chimney. He turns his back to warm his hands.”</p>',
            [
              [
                'Keep his counsel',
                () => {
                  state.moon = state.informant = true
                  store()
                  close()
                  say('You can risk a longer look behind the hanging.')
                },
              ],
              ['Take leave', close],
            ],
          )
        },
      ])
    }
    choices.push(['Speak to ' + m.name, () => work.talk(g, m)], ['Look away', close])
    const hint =
      seen && kind === 'seal' && marks.seal && !state.admitted
        ? '<p class="fine">A fault in a seal might take a messenger all the way up the stair.</p>'
        : ''
    display('object', m.name, title, '<p class="watching">' + (seen ? text : before) + '</p>' + hint, choices)
  }
  function watch(g, m) {
    const frame = { watch: m, view: [], focus: [], zoom: 0 }
    g.focus = frame
    present(g, frame, false)
    update(g, 0)
  }
  function update(g, dt) {
    const frame = g.focus
    if (g.mode !== 'object' || !frame?.watch) return
    const m = frame.watch
    const { kind, raised } = m.business
    const wine = kind === 'wine',
      ring = kind === 'signet'
    if (raised > 0.92 && !frame.seen) {
      frame.seen = true
      present(g, frame, true)
    }
    // Start wide enough to see the pouch. Follow the paper up, easing
    // in to see the impression. Leave room for the moving cup and face.
    frame.zoom = lerp(frame.zoom, raised, 1 - Math.exp(-7 * dt))
    const f = frame.zoom
    const h = m.head.position.y
    const a = Math.atan2(g.p.x - m.root.position.x, g.p.z - m.root.position.z)
    if (wine) {
      aim.set(0.052, h - 0.252 + 0.144 * f, 0.193)
      eye.set(0.48, h + 0.068, 0.97 - 0.29 * f)
    } else {
      aim.set(0.086 - 0.04 * f, lerp(0.158, h - (kind === 'seal' ? 0.26 : 0.196), f), 0.18 + 0.197 * f)
      eye.set(lerp(0.33, ring ? 0.123 : 0.038, f), lerp(0.34, h - 0.194, f), 0.975 - 0.252 * f)
    }
    const toWorld = (v) =>
      v.add(m.hips.position).multiplyScalar(m.height).applyAxisAngle(up, a).add(m.root.position)
    toWorld(eye).toArray(frame.view)
    toWorld(aim).toArray(frame.focus)
  }
  return { watch, update }
}
const up = new Vector3(0, 1, 0)
