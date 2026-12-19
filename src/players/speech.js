// Turn a written line into mouth movement: one opening for each syllable,
// a rest at each comma and stop, and a closed mouth once the line is said.
const opening = { a: 1, o: 0.92, e: 0.68, i: 0.5, u: 0.56, y: 0.5 }

export function mouthing(text, tempo = 1) {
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
    const vowels = word.match(/[aeiouyàâäéèêëîïôöùûü]+/g) || ['e']
    // A final e after a consonant is silent: name, like, hope.
    if (vowels.length > 1 && /[^aeiouyl]e$/.test(word)) vowels.pop()
    if (!accents.length || at - accents.at(-1) > (word.length > 4 ? 1.36 : 1.85)) {
      accents.push(at + (accents.length ? 0.08 : 0.28))
    }
    for (const v of vowels) {
      const length = pace * (vowels.length === 1 ? 1.25 : 1) * (v.length > 1 ? 1.2 : 1)
      const round = /[ouôöùûü]/.test(v[0]) ? 1 : /[eiéèêëîï]/.test(v[0]) ? -0.4 : 0
      beats.push([at, length, opening[v[0]] ?? 0.7, round])
      at += length
    }
    // The lips meet between words.
    at += 0.05
  }
  const end = at + 0.15
  let i = 0,
    accent = 0
  return (time) => {
    if (!beats.length) return { open: 0, done: true }
    if (beats[i][0] > time) i = accent = 0
    while (accent + 1 < accents.length && time >= accents[accent + 1] - 0.53) accent++
    while (i < beats.length - 1 && beats[i + 1][0] <= time) i++
    const [start, length, wide, shape] = beats[i]
    const u = (time - start) / length
    const open = u >= 0 && u <= 1 ? wide * Math.sin(Math.PI * u) ** 0.75 : 0
    return {
      open,
      round: shape * open,
      done: time >= end,
      accent,
      time: time - accents[accent],
    }
  }
}

// Lift the elbow before a stressed word. The wrist opens a beat later,
// then settles while the other hand stays quieter.
const ease = (t) => {
  const u = Math.max(0, Math.min(1, t))
  return u * u * (3 - 2 * u)
}
export function gesture(time) {
  const lift = ease((time + 0.53) / 0.48) * (1 - ease((time - 0.16) / 0.71))
  const open = ease((time + 0.32) / 0.34) * (1 - ease((time - 0.24) / 0.76))
  const nod = ease((time + 0.34) / 0.26) - 2.3 * ease((time + 0.08) / 0.22) + 1.3 * ease((time - 0.14) / 0.38)
  return { lift, open, nod }
}
