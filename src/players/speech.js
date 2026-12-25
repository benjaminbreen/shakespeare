// Turn a written line into mouth movement: one opening for each syllable,
// a rest at each comma and stop, and a closed mouth once the line is said.
const opening = { a: 1, o: 0.92, e: 0.68, i: 0.5, u: 0.56, y: 0.5 }

// `seconds` is how long the line takes when it is heard, if it is.
export function mouthing(text, tempo = 1, seconds = 0) {
  const beats = [],
    accents = []
  const pace = 0.165 / (0.9 + 0.2 * tempo)
  let at = 0.12
  const plain = String(text).replace(/<[^>]*>/g, ' ')
  for (const token of plain.match(/[\p{L}’']+|[^\p{L}\s]+/gu) || []) {
    if (!/\p{L}/u.test(token)) {
      at += /[.!?…]/.test(token) ? 0.4 : /[,;:—–]/.test(token) ? 0.2 : 0.03
      continue
    }
    const word = token.toLowerCase()
    const vowels = [...word.matchAll(/[aeiouyàâäéèêëîïôöùûü]+/g)]
    if (!vowels.length) vowels.push({ 0: 'e', index: 0 })
    // A final e after a consonant is silent: name, like, hope.
    if (vowels.length > 1 && /[^aeiouyl]e$/.test(word)) vowels.pop()
    // A hand is lifted for a word every three seconds or so, and is down again
    // before the next.
    if (!accents.length || at - accents.at(-1) > (word.length > 4 ? 2.7 : 3.4)) {
      accents.push(at + (accents.length ? 0.08 : 0.7))
    }
    let lastEnd = 0
    for (const match of vowels) {
      const v = match[0]
      const length = pace * (vowels.length === 1 ? 1.25 : 1) * (v.length > 1 ? 1.2 : 1)
      const round = /[ouôöùûü]/.test(v[0]) ? 1 : /[eiéèêëîï]/.test(v[0]) ? -0.4 : 0
      // B, P and M press both lips together. F and V tuck the lower lip
      // against the upper teeth. Keep the timing of the vowels and pauses.
      const consonants = word.slice(lastEnd, match.index)
      lastEnd = match.index + v.length
      const final = match === vowels.at(-1) ? word.slice(lastEnd) : ''
      beats.push({
        at, length, round, wide: opening[v[0]] ?? 0.7,
        press: /[bpm]/.test(consonants), bite: /[fv]/.test(consonants),
        endPress: /[bpm]/.test(final), endBite: /[fv]/.test(final),
      })
      at += length
    }
    // The lips meet between words.
    at += 0.05
  }
  const end = at + 0.15
  let i = 0,
    accent = 0
  const quicker = seconds > 0.3 ? end / (seconds + 0.12) : 1
  return (time) => {
    time *= quicker
    if (!beats.length) return { open: 0, done: true }
    if (beats[i].at > time) i = accent = 0
    while (accent + 1 < accents.length && time >= accents[accent + 1] - lifts) accent++
    while (i < beats.length - 1 && beats[i + 1].at <= time) i++
    const beat = beats[i], next = beats[i + 1]
    const u = (time - beat.at) / beat.length
    const lead = ease(1 - Math.abs(u) / 0.34)
    const endBeat = ease(1 - Math.abs(1 - u) / 0.36)
    const anticipation = next ? ease(1 - Math.abs(next.at - time) / 0.074) : 0
    const press = Math.max(lead * beat.press, endBeat * beat.endPress, anticipation * !!next?.press)
    const bite = Math.max(lead * beat.bite, endBeat * beat.endBite, anticipation * !!next?.bite)
    const wide = u >= 0 && u <= 1 ? beat.wide * Math.sin(Math.PI * u) ** 0.75 : 0
    const open = (wide + 0.14 * bite) * (1 - press)
    return {
      open,
      press, bite,
      round: (beat.round * open + 0.19 * (next?.round || 0) * anticipation) * (1 - press),
      done: time >= end,
      accent,
      time: time - accents[accent],
    }
  }
}

// Lift the elbow before a stressed word. The wrist opens a beat later,
// then settles while the other hand stays quieter. A gesture begins `lifts`
// seconds before its word and takes a little over two in all.
export const lifts = 0.78
const ease = (t) => {
  const u = Math.max(0, Math.min(1, t))
  return u * u * (3 - 2 * u)
}
export function gesture(time) {
  const lift = ease((time + lifts) / 0.76) * (1 - ease((time - 0.3) / 1.1))
  const open = ease((time + 0.48) / 0.52) * (1 - ease((time - 0.36) / 1.05))
  const nod = ease((time + 0.5) / 0.42) - 1.9 * ease((time + 0.08) / 0.38) + 0.9 * ease((time - 0.3) / 0.62)
  return { lift, open, nod }
}
