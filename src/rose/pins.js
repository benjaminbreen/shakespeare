import { Vector3 } from 'three'
import { measures } from './plan.js'
const chapters = 'https://reconstructingtherose.tome.press/chapter/'
const archive = 'https://henslowe-alleyn.org.uk/catalogue/mss-7/'
const london = 'https://www.londonmuseum.org.uk/collections/v/'
export function labels(toggle, parent, open) {
  const data = []
  const add = (where, at, label, status, note, link, caption) => {
    const el = document.createElement('button')
    el.className = 'pin pin' + status
    el.textContent = label
    el.hidden = true
    el.onclick = () =>
      open(
        label,
        ['Excavated evidence', 'Reconstruction', 'Written evidence'][status],
        note,
        link.includes('https') ? link : chapters + link + '/',
        caption,
      )
    parent.append(el)
    data.push({ at, where: where.split(' '), el })
  }
  add(
    'yard gallery',
    [-2.76, 2.24, -0.76],
    'Pillar bases',
    0,
    'Two brick pads over reused ship planking fix the spacing of the stage supports. The painted shafts follow the two centres. Neither their section nor their height survives.',
    '5-8-4-stage-pillars',
    'Clegg §5.8.4 · MOLA plate',
  )
  add(
    'yard gallery west',
    [1.82, 0.7, 0.096],
    'Stage front',
    0,
    (p) =>
      'The stage was rebuilt on mortared stone. The model here spans ' +
      measures(p).front.toFixed(2) +
      ' m across the front. The printed plan measures about 7.6 m on its scale bar. Try 8.4 m in Plan to test the published estimate.',
    '5-8-the-stage',
    'Clegg §5.8 · Stage dimensions',
  )
  add(
    'yard gallery',
    [2.84, 3.24, -4.58],
    'Stage doors',
    1,
    'Several texts associated with the later Rose require separate entrances. We have placed one in each angled return of the back wall. The paired leaves, panel patterns and central traverse are choices.',
    '5-9-2-stage-doors',
    'Clegg §5.9.2 · Stage directions',
  )
  add(
    'yard stage',
    [0.07, 8.04, -2.06],
    'Painted heavens',
    1,
    'There is evidence for a cover and a payment to paint the stage. This star field, sun and palette were designed for the model. No surviving scheme locates the paint.',
    '5-8-5-roof-or-cover-over-the-stage',
    'Clegg §5.8.5 · The cover',
  )
  add(
    'yard gallery',
    [0, 6.58, -5.59],
    'Upper room',
    2,
    'Henslowe paid to finish a room above the tiring house. The open central bay, its curtains and the height of the rail are proposed. Its use in any particular play remains open.',
    archive + '005-verso/',
    'Dulwich College · MS VII, f. 5v',
  )
  add(
    'yard stage west gallery',
    [-4.8, 0.12, 2.4],
    'Yard surface',
    0,
    'A slight hollow marks the leading edge of the roof. Rain falling off that roof cut a line in the compacted yard, whose upper deposits included cinders and broken hazelnut shells.',
    '5-4-the-yard',
    'Clegg §5.4 · Phase II yard',
  )
  add(
    'stage gallery',
    [2.31, 4.52, 10.96],
    'Gallery height',
    1,
    'No view settles how many tiers the Rose had. The heights here come from a contract for the Fortune in 1600. Open Controls to try two tiers instead of three.',
    'https://henslowe-alleyn.org.uk/documents/259/Transcript_muns1-22-01r.pdf#page=2',
    'Fortune contract · Muniment 22',
  )
  add(
    'stage gallery',
    [-1.64, 1.3, 11.37],
    'South entry',
    1,
    'Heavy wear and possible threshold masonry suggest a way in. The exact opening and descent to the lower yard are inferred.',
    '4-5-2-main-entrance-to-the-playhouse',
    'Clegg §4.5.2 · Access',
  )
  add(
    'stage yard gallery west',
    [-7.58, 0.94, 4.41],
    'Western passage',
    0,
    'Two parallel walls are 1.47 m apart. Stairs here would help to explain local strengthening of the masonry. The paths of the two internal flights are hypothetical.',
    '4-6-ingressus-or-entrance-into-the-lower-gallery',
    'Clegg §4.6 · Western footings',
  )
  add(
    'west',
    [-7.59, 2.28, 5.41],
    'Money pot',
    1,
    'The Rose produced fragments of money pots. The little pot on this shelf follows a complete example, 104 mm tall and 78 mm wide. Its green glaze and vertical coin slot come from that comparison.',
    london + 'object-114727/money-pot/',
    'London Museum · A4582',
  )
  add(
    'yard west gallery',
    [-7.55, 5.58, -0.11],
    'Turned oak',
    0,
    'An oak turning recovered from demolition debris is 435 mm long. The accounts contain two purchases of two dozen balusters. Their placement along these particular rails is a reconstruction.',
    london + 'object-119526/rose-theatre-baluster/',
    'London Museum · SBH88[281]〈96〉',
  )
  add(
    'back',
    [-1.64, 3.22, -8.23],
    'Players’ clothes',
    1,
    'These garments illustrate the function of this space. A 1593 letter describes another company, Pembroke’s Men, having to pawn its apparel. It supplies no inventory of clothes here.',
    'https://henslowe-alleyn.org.uk/catalogue/mss-1/article-014/',
    'Dulwich College · MS I, article 14',
  )
  add(
    'back',
    [-0.44, 2.2, -8.76],
    'Rear entrance',
    2,
    'Henslowe paid for a small shelter at the tiring-house door. The north opening and the hinges and boards shown here test one possible position.',
    archive + '005-verso/',
    'Dulwich College · MS VII, f. 5v',
  )
  add(
    'lane',
    [-2.56, 4.43, 15.21],
    'Rose sign',
    1,
    'A later account by Johannes de Witt associates the names of the Rose and Swan with their signboards. The five-petalled device over this entrance is an original design.',
    '4-2-1-the-sign-of-the-rose',
    'Clegg §4.2.1 · Signboards',
  )
  add(
    'lane aerial',
    [-3.23, 0.948, 18.39],
    'Common sewer',
    2,
    'Orders in 1588 and 1590 concern the channel and overhanging willows by the playhouse. A ditch intervened between road and playhouse. The timber crossing is reconstructed.',
    'https://ereed.org/records/rosep-ridm90830136/',
    'Commissioners for Sewers · 1588',
  )
  add(
    'aerial gallery',
    [1.84, 10.125, -1.3],
    'Shingle cover',
    1,
    'An oak fragment may be a shingle. It does not identify its roof. This lighter material would reduce the load on the two supports. Tile is another possibility.',
    london + 'object-119523/rose-theatre-shingle/',
    'London Museum · SBH88[388]〈285〉',
  )
  add(
    'aerial',
    [-7.9, 12.55, 5.8],
    'Straw thatch',
    0,
    'A fragment of thatch and a fastening survive. The roof around the galleries uses straw. The ridge, roof pitch and treatment of the eaves are inferred.',
    '4-15-roof',
    'Clegg §4.15 · Thatch and spar',
  )
  add(
    'aerial lane',
    [-18.61, 2.5, 9.12],
    'Victualling house',
    1,
    'The southwest building is associated with the right to sell provisions in the earlier deed. The L-shaped footprint has physical evidence. The upper work and service shutter are imagined.',
    '6-1-the-building',
    'Clegg §6.1 · Building 1',
  )
  add(
    'dig',
    [0.25, 0.7, -0.14],
    'Brick pads',
    0,
    'Light lines follow selected stretches of the excavated wall plan. The brick pads are drawn at their own diagram locations. Gold dots show the centres used by the 3D model. The spacing adjustment is smaller than one image pixel.',
    '5-1-alterations-to-the-playhouse',
    'MOLA · Clegg fig. 78',
  )
  let on = false
  toggle.onclick = () => {
    on = !on
    toggle.setAttribute('aria-pressed', on)
    toggle.setAttribute('aria-label', on ? 'Hide evidence labels' : 'Show evidence labels')
    if (!on) for (const { el } of data) el.hidden = true
  }
  const pos = new Vector3()
  return (cam, location, p) => {
    if (!on) return
    cam.updateMatrixWorld()
    const used = []
    for (const { at, where, el } of data) {
      pos.set(...at).project(cam)
      const x = (1 + pos.x) * 0.5 * innerWidth,
        y = (1 - pos.y) * 0.5 * innerHeight
      el.hidden =
        pos.z > 1 ||
        pos.z < 0 ||
        !where.includes(location) ||
        x < 70 ||
        x > innerWidth - 70 ||
        y < 126 ||
        y > innerHeight - 150 ||
        used.some(([s, t]) => Math.abs(x - s) < 157 && Math.abs(y - t) < 54)
      if (!el.hidden) {
        el.style.transform =
          'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) translate(-50%,-100%)'
        used.push([x, y])
      }
    }
  }
}
