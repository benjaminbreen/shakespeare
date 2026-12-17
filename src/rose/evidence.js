import records from '../../Rose-records.md?raw'
const site = 'https://reconstructingtherose.tome.press/chapter/'
const source = (page, label) =>
  '<a href="' +
  (page.startsWith('http') ? page : site + page + '/') +
  '" target="_blank" rel="noopener">' +
  label +
  ' ↗</a>'
const museum = 'https://www.londonmuseum.org.uk/collections/v/object-119526/rose-theatre-baluster/'
export const evidence = {
  dig: [
    'How to read the footings',
    'Light stone marks selected surviving lines. The dotted ochre outlines show a proposed completion. Look at how little of the eastern curve can be checked.',
    'The relief separates the two. It does not reproduce trench depths, masonry courses or the outline of the excavation. The red brick pads on planking mark the pair of supports. The gold points give the fitted centres.',
    source('5-1-alterations-to-the-playhouse', 'MOLA plans in Clegg, fig. 78'),
  ],
  yard: [
    'What lies underfoot?',
    'The second yard slopes gently towards the stage. Its compacted surface contained ash, clinker, silt and cracked hazelnut shells. The shells were part of the floor.',
    'Earlier visitors stood on a more steeply sloping mortar surface. During the rebuilding, the old stage front disappeared beneath the new fill. The shallow dark line across this yard suggests where rain fell from the stage roof.',
    source('5-4-the-yard', 'Yard levels and deposits'),
  ],
  stage: [
    'Two pillars, one measurement',
    'The two brick bases rest on reused planks from a ship. Their centres are 6.24 metres apart. This pair fixes a line through the playing space even though the stage front was incompletely excavated.',
    'The taper follows the published plan. The wooden shafts, capitals, starry ceiling and colours are proposals. The heavens have no flying throne here. The surviving account for that work is dated June 1595.',
    source('5-8-4-stage-pillars', 'The pillar bases') +
      ' · ' +
      source('5-8-5-roof-or-cover-over-the-stage', 'The drip line'),
  ],
  back: [
    'Behind the stage doors',
    'Henslowe paid for a room above the tiring house and for work at its rear door. The north end of the building was reshaped around the second stage.',
    'The passage, double doors to the stage, hanging clothes and chests imagine how a company might have used this tight space. No wardrobe arrangement or complete elevation survives.',
    source('https://henslowe-alleyn.org.uk/catalogue/mss-7/005-verso/', 'Dulwich MS VII, f. 5v'),
  ],
  west: [
    'The western passage',
    'Here two parallel brick walls run 1.47 metres apart. Heavy foundations nearby suggest that the frame had to carry an extra load.',
    'A stair to the gallery is one reading. A green-topped money pot stands on the shelf to your left. The Rose yielded pottery fragments. The complete pot and its position here are conjectural.',
    source('4-6-ingressus-or-entrance-into-the-lower-gallery', 'The west entrance') +
      ' · ' +
      source(
        'https://www.londonmuseum.org.uk/collections/v/object-119525/rose-theatre-money-pot-knop/',
        'Excavated pottery',
      ),
  ],
  gallery: [
    'A rail from the rubble',
    'A damaged piece of turned oak from the Rose measures 435 mm long. The diameter narrows from 60 mm to 28 mm at its tenon. The timber survives without its original railing.',
    'Two entries in the rebuilding accounts total four dozen turned balusters. Look for the 48 turned uprights in the four bays nearest the stage on the second level. Their position is an experiment. In Controls you can remove the third tier and compare the sightlines.',
    source(museum, 'London Museum · SBH88[281]〈96〉'),
  ],
  lane: [
    'Crossing the sewer',
    'An open ditch lay between the Rose and Maiden Lane. The local sewer commissioners wanted willows lopped and the channel cleared.',
    'The small house to the west could have supplied food and drink. A worn surface suggests traffic into the south bay. The footbridge, door and stair follow one plausible route between them.',
    source('https://ereed.org/records/rosep-ridm90830136/', 'Commissioners for Sewers, 1588') +
      ' · ' +
      source('4-5-2-main-entrance-to-the-playhouse', 'The entrance'),
  ],
  aerial: [
    'An uneven footprint',
    'The rebuilding pushed the stage roughly two metres north, keeping much of the old southern frame. Fifteen unequal bays fit the result.',
    'The plan completes missing parts of the east side. Compare the excavated lines with the inferred outline. The surrounding roofs are scenery and do not represent a property survey.',
    source('5-1-alterations-to-the-playhouse', 'Excavation and proposed plan, fig. 78'),
  ],
}
export const book = records
const inline = (s) =>
  s
    .replace(/&(?!(?:lt|gt|amp);)/g, '&amp;')
    .replaceAll('<', '&lt;')
    .replace(/\[((?:[^\[\]]|\[[^\]]*\])+)\]\((https?:\/\/[^)]+)\)/g, (_, label, url) => source(url, label))
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
export const notes = book
  .split('\n')
  .filter((s) => s && !s.startsWith('# '))
  .map((s) => {
    if (s.startsWith('##')) return '<h3>' + inline(s.replace(/^#+ /, '')) + '</h3>'
    if (s.startsWith('| ')) {
      const [key, read, decision] = s
        .slice(1, -1)
        .split('|')
        .map((c) => inline(c.trim()))
      if (key === '---' || key === 'London Museum object' || key === 'Dulwich MS VII') return ''
      return (
        '<div class="entry finding"><strong>' +
        key +
        '</strong><div>' +
        read +
        ' <em>' +
        decision +
        '</em></div></div>'
      )
    }
    return '<div class="entry">' + inline(s.replace(/^- /, '')) + '</div>'
  })
  .join('')
