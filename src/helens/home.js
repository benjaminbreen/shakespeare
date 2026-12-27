import { marsh, roll } from './close.js'
import { save } from '../world/save.js'
import { deskNoise } from '../sound.js'
import { broad } from '../game/prompt.js'
import { takeSeat } from './desk.js'
import churchFile from './Church.md?raw'
import gateFile from './Gate.md?raw'
import parishFile from './Lodgings.md?raw'
export const lodgingsNote = [parishFile, churchFile, gateFile].join('\n\n')
const annals =
  'https://upload.wikimedia.org/wikipedia/commons/4/4b/The_annals_of_St._Helen%27s%2C_Bishopsgate%2C_London_%28IA_annalsofsthelens00coxj%29.pdf#page='
const order = annals + '155'
const voices = {
  pump: ['Nan', 'At the pump', 'The handle is stiff, sir. You must lean upon it.'],
  keys: [
    'Giles',
    'A keeper of keys',
    'One key for the gate, one for the hall. The woman who lets the rooms keeps a key to them all.',
  ],
  book: [
    'Hugh',
    'A parish clerk',
    'When you have done with your pen, master, lend it me. I have eleven burials to write in the book.',
  ],
  cloth: ['Alice', 'A laundress', 'I hung out one sheet to dry, and he saith that I shall lose him his garden.'],
  errand: ['Simon', 'A porter', 'I go north to the fields with nothing, sir, and come back to the river with a full load.'],
  silk: ['Judith', 'A mercer’s maid', 'My mistress buys silk by the yard, and she hath not paid me since midsummer.'],
  pack: ['Rob', 'A carrier', 'This is a gentleman’s trunk, sir. He told me that it was light.'],
  bill: ['Walter', 'At Crosby Place', 'That window is bigger than my whole chamber. They dine within it.'],
  note: ['Isabel', 'A neighbour', 'My sister hath a chamber to let too, sir. It is dark, but it is cheap.'],
  key: [
    'Edmund',
    'A serving man',
    'Look to the gate at the lower end. They have mended the lock, and lost the key.',
  ],
  player: [
    'Edward',
    'Scrivener',
    'I have copied six hundred lines since morning, and the attorney asks for as many again.',
  ],
}
export const neighbour = (key) => voices[key]?.[0]
export const trade = (key) => voices[key]?.[1]
// The lodging's part of the save: the page on the desk, the neighbours'
// remarks Will kept, and whether the washing was settled.
const part = save.section('home', { legacy: (old) => [{ data: old.parse('sit-st-helen-folio-1') }] })
const page = { draft: '', kept: [], resolved: false }
let permanent = save.lasting
{
  const data = part.read()
  if (typeof data?.draft === 'string') page.draft = data.draft
  if (Array.isArray(data?.kept)) page.kept = data.kept.filter((k) => Object.hasOwn(voices, k))
  page.resolved = data?.resolved === true
}
export function keptVoices() {
  return page.kept.map((key) => voices[key])
}
function store() {
  permanent = part.write(page) && save.lasting
}
export function prepareHome(h) {
  h.laundry.visible = !page.resolved
  h.room.write(page.draft)
}
const proof = (url, title) =>
  '<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + title + ' ↗</a>'
const showSource = (ui) =>
  ui.display(
    'evidence',
    'Bishopsgate · The evidence',
    'Was this Will’s room?',
    '<p><b>October 1593</b> &nbsp; We don’t know where Shakespeare slept that month.</p>' +
      '<p><b>1597–98</b> &nbsp; The parish tax lists connect him with St Helen’s. Neither gives a street number or a moving date.</p>' +
      '<p><b>A possible site</b> &nbsp; Geoffrey Marsh suggests lodgings in a group of former priory properties near today’s 35 Great St Helen’s. We have imagined the green door and the room above it.</p>' +
      '<div class="notes">' +
      proof(roll, 'See the 1597 default roll') +
      '<br>' +
      proof(marsh, 'Find 9 on the parish plan') +
      '</div>',
    [
      [
        ui.district.close.room.has(ui.p.x, ui.p.z) ? 'Sit at the desk' : 'Find the green door',
        () => {
          ui.close()
          if (ui.district.close.room.has(ui.p.x, ui.p.z)) write(ui)
          else ui.place(-27, -1.09, 0, -0.135)
        },
      ],
      ['Return', ui.close],
    ],
  )

function write(ui) {
  const { district, profile, inspect, close, lines } = ui
  const h = district.close
  h.writer ??= takeSeat(district.root, profile, h.room.x, h.room.z)
  const side = { view: [-23.34, 4.58, -4.72], focus: [-22.15, 4.23, -6.2], writing: true }
  let onPaper = false
  function swap() {
    deskNoise('page')
    onPaper = !onPaper
    side.paper = onPaper
    if (onPaper) Object.assign(side, { view: [-21.85, 4.72, -6.235], focus: [-21.72, 4.034, -6.228] })
    else Object.assign(side, { view: [-23.34, 4.58, -4.72], focus: [-22.15, 4.23, -6.2] })
    document.querySelector('#seeLeaf').textContent = onPaper ? 'Watch Will' : 'Look at the page'
  }
  function exportText() {
    const url = URL.createObjectURL(new Blob([leaf.value], { type: 'text/plain;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'A leaf from St Helens.txt'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
  }
  inspect(
    side,
    'A loose leaf',
    '<div class="quarto"><label for="folioDraft">Write a speech or a scene</label>' +
      '<textarea id="folioDraft" spellcheck="false" placeholder="Enter …"></textarea>' +
      '<small id="inkState" aria-live="polite"></small><label for="overheard">Lines you have heard</label>' +
      '<select id="overheard"></select><button id="takeLine">Copy into the draft</button>' +
      '<button id="seeLeaf">Look at the page</button></div>',
    [
      ['Download the leaf', exportText],
      ['Sleep until morning', ui.sleep],
      ['Leave the desk', close],
    ],
  )
  const leaf = document.querySelector('#folioDraft')
  const select = document.querySelector('#overheard')
  const insert = document.querySelector('#takeLine')
  const note = document.querySelector('#inkState')
  const entries = [
    ...page.kept.map((k) => ({ name: voices[k][0], line: voices[k][2] })),
    ...lines.filter((q) => typeof q?.line === 'string'),
  ]
  // A real local order and the player's kept lines can sit side by side.
  entries.push({
    name: 'Vestry, 1565',
    line: 'It is ordered that none shall drye any clothes in the Church Yard.',
  })
  entries.forEach(({ name, line }, i) => select.add(new Option(name + ' · ' + line, String(i))))
  leaf.value = page.draft
  function status() {
    note.textContent = permanent
      ? page.draft
        ? 'Saved in this browser'
        : 'Saves as you write'
      : 'Kept in this tab only · download to keep a copy'
  }
  status()
  leaf.oninput = () => {
    page.draft = leaf.value
    h.room.write(page.draft)
    store()
    status()
  }
  insert.onclick = () => {
    const line = entries[select.selectedIndex].line
    const pos = leaf.selectionStart
    leaf.setRangeText(
      (pos && !/\s/.test(leaf.value[pos - 1]) ? ' ' : '') + line,
      pos,
      leaf.selectionEnd,
      'end',
    )
    leaf.oninput()
    leaf.focus()
  }
  document.querySelector('#seeLeaf').onclick = swap
}

function keep(ui, key) {
  if (!page.kept.includes(key)) page.kept.unshift(key)
  store()
  ui.close()
  ui.rememberLine(voices[key][0], voices[key][2])
}
function washing(ui) {
  const { district, close } = ui
  const taken = page.resolved
  ui.display(
    'evidence',
    'The vestry · 4 November 1565',
    'A sheet in the sun',
    '<blockquote>“It is ordered that none shall drye any clothes in the Church Yard.”</blockquote>' +
      '<p>The vestry made that order nearly thirty years ago. The little gardens about the cross came with a duty: let a neighbour dry linen here and you could lose your garden.</p><p>Our laundress and her quarrel are imagined.</p>' +
      '<div class="notes">' +
      proof(order, 'St Helen’s vestry minutes · Cox, p. 105') +
      '</div>',
    taken
      ? [['Leave the garden', close]]
      : [
          [
            'Bring down the linen',
            () => {
              district.close.laundry.visible = false
              page.resolved = true
              keep(ui, 'cloth')
            },
          ],
          ['Let it dry', close],
        ],
  )
}
// A neighbour's remark, which Will may keep for his book.
export function listen(ui, person) {
  const key = person.story
  const [name, trade, line] = voices[key]
  ui.talk(person, trade, name, '<p>“' + line + '”</p>', [
    [page.kept.includes(key) ? 'Return to the walk' : 'Keep that line', () => keep(ui, key)],
    ...(key === 'cloth' ? [['Why this quarrel?', () => washing(ui)]] : []),
    ...(key === 'keys' ? [['Who lived here?', () => showSource(ui)]] : []),
    ['Fare you well', ui.close],
  ])
}
export function atHome(ui) {
  const { district, p, conversation, record, inspect, close, place, visit } = ui
  const { room, stops, well } = district.close
  // Whether he is by a spot, and the offer then belongs to that spot.
  let spot = null
  const by = (x, z, r) => Math.hypot(p.x - x, p.z - z) < r && !!(spot = { x, z })
  const offer = (label, fn, at = spot) => ui.offer(label, fn, at)
  if (room.has(p.x, p.z)) {
    if (by(room.x + 1.051, room.z - 2.5, 1.68)) return offer('Go to bed', ui.sleep)
    if (by(...room.door, 1.47)) return offer('Down to the close', () => place(-27, -2.12, 2.04, -0.04))
    if (by(...room.desk, 2.17)) return offer('Sit down to write', () => write(ui))
    if (by(...room.window, 1.28))
      return offer('Look out over the close', () => {
        inspect(
          { view: [-23.5, 4.78, -4.09], focus: [-18.72, 0.92, 10.44] },
          'Across the yard',
          '<p>The ten houses opposite stand on the Crane estate. The parish pump is on this side of the row.</p>',
          [
            ['See the evidence', () => showSource(ui)],
            ['Step back', close],
          ],
        )
      })
    return offer('Who lived here?', () => showSource(ui), broad)
  }
  if (by(room.x, room.z, 3.15)) return offer('Go up to Will’s room', () => place(...stops.chamber))
  if (by(-18.77, 10.44, 2.17))
    return offer('Work the parish pump', () => {
      deskNoise('pump')
      well.draw()
      inspect(
        { view: [-17.25, 1.67, 8.29], focus: [-18.72, 1.14, 10.47] },
        'Graves without stones',
        '<p>Most graves here have no stone. The parish recorded where people were buried by what stood nearest, such as this pump or the ash trees.</p>' +
          '<p>Peter, son of Baldwyn Eightshilling, was buried on 23 October 1593. The printed extract does not say where.</p><div class="notes">' +
          proof(annals + '146', 'St Helen’s burial register · Cox, p. 96') +
          '</div>',
        [
          [
            'Work the handle again',
            () => {
              deskNoise('pump')
              well.draw()
            },
          ],
          ['Step back', close],
        ],
      )
    })
  if (by(-10.86, -5.64, 2.67))
    return offer(page.resolved ? 'Read the order' : 'Whose linen?', () => washing(ui))
  if (by(-3.48, -7, 2.71))
    return offer('The physician’s door', () =>
      record({
        subject: 'Dr Peter Turner',
        text: 'Dr Turner, a physician, has lived here since 1589. His house, called the Cloister, takes up part of the old nunnery. This red brick front is our reading of the site.',
        url: marsh,
        credit: 'Marsh · figures I.5 and I.11',
      }),
    )
  if (by(-53, 0, 3.45))
    return offer('The gatehouse bells', () =>
      record({
        subject: 'Bells over the street',
        text: 'St Helen’s has four bells, and they hang here over the entry from Bishopsgate Street, not at the church. The width of the passage follows measurements in a vestry agreement of 1696.',
        url: annals + '164',
        credit: 'St Helen’s vestry · June 1696',
      }),
    )
  if (by(-57.7, 30, 4.6))
    return offer('Read about Crosby Place', () =>
      record({
        subject: 'Crosby Place',
        text: 'Sir John Crosby’s great stone hall stands back from the street, through the arch. Stow says that Richard, Duke of Gloucester, lodged here before he took the crown. The entrance across the court leads to the passage beneath the hall gallery.',
        url: 'https://mapoflondon.uvic.ca/stow_1598_BISH1.htm',
        credit: 'John Stow · Bishopsgate Ward, 1598',
      }),
    )
  if (by(0, -4.32, 3.12) || by(0, 4.3, 3.28) || by(12.2, 8.6, 3.15))
    return offer('Look at the two doors', () =>
      record({
        subject: 'One parish, two naves',
        text: 'The church has two doors because it has two naves side by side. The Benedictine nuns used the one on the left and the parish the one on the right. When Henry VIII closed the nunnery the parish was given both. The bells hang at the street gate.',
        url: marsh,
        credit: 'Marsh · parish plan and west front',
      }),
    )
  if (p.z > 32 && p.x > 10)
    return offer('Return to Cheapside', () => visit('city'), null)
  // A neighbour near by (src/town/ finds the nearest in sight).
  if (conversation) return offer(...conversation)
  if (by(-27, -4, 11.25)) return offer('Where did Will live?', () => showSource(ui), broad)
}
