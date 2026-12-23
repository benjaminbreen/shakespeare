import { tunes, tuneDuration, tunePhrases, partFor } from '../audio/tunes.js'

// A book entry remembers the first hearing. A stage cue needs only the
// tune's stable identifier. Changing its words never changes the original.
export const tune = (id) => tunes.find((t) => t.id === id)
export const tuneOf = (e) => e?.kind === 'tune' && e.id.startsWith('tune-') && tune(e.id.slice(5))
export const airs = (book) => book.map(tuneOf).filter(Boolean)
export const music = { song: 'Song', entrance: 'Entrance', dance: 'Dance' }
export const sings = (line) => line.gesture === 'song'
export const spoken = (line) => sings(line) || line.gesture === 'speak' || line.gesture === 'aside'
export const arrangement = (gesture) => (gesture === 'song' ? 'air' : gesture)

export function tuneEntry(id, place, origin) {
  const air = tune(id)
  if (!air) return
  return {
    id: 'tune-' + id,
    title: air.title,
    kind: 'tune',
    tags: ['music', 'song'],
    source: [origin, air.source].filter(Boolean).join(' · '),
    ...(place ? { place } : {}),
    text: air.description,
  }
}

export function setGesture(line, gesture, preferred) {
  if (Object.hasOwn(music, gesture)) {
    const air = tune(line.tune) || preferred
    if (!air) return
    line.tune = air.id
  } else delete line.tune
  line.gesture = gesture
}

export function musicLabel(line) {
  const air = tune(line.tune)
  return air ? music[line.gesture] + ' · ' + air.title : ''
}

export function tuneSelect(line, i, known, esc, locked = false) {
  return `<select data-tune="${i}" aria-label="Tune for line ${i + 1}" ${locked ? 'disabled' : ''}>${known
    .map((t) => `<option value="${esc(t.id)}" ${t.id === line.tune ? 'selected' : ''}>${esc(t.title)}</option>`)
    .join('')}</select>`
}

export const durationOf = (line) => tuneDuration(line.tune, arrangement(line.gesture))

// Count attacks, skipping rests and tied notes. The next line begins on
// its first note even when the air has a pickup or a pause between lines.
export function phraseGuide(id) {
  const { melody, pickup = 0, pulse } = partFor(id)
  const attacks = melody.flatMap((note, i) => note ? [(i - pickup) * pulse] : [])
  let offset = 0
  return tunePhrases(id).map((count) => {
    const at = attacks[offset]
    offset += count
    return { at, count }
  })
}

export function balladBonus(lines, pair) {
  return lines.some((l) => sings(l) && l.text.trim() && pair[l.speaker]?.skill === 'Ballads') ? 5 : 0
}
