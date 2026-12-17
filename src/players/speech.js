// Turn a written line into mouth movement: one opening for each syllable,
// a rest at each comma and stop, and a closed mouth once the line is said.
const opening = { a: 1, o: 0.92, e: 0.68, i: 0.5, u: 0.56, y: 0.5 }

export function mouthing(text, tempo = 1) {
  const beats = []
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
    for (const v of vowels) {
      const length = pace * (vowels.length === 1 ? 1.25 : 1) * (v.length > 1 ? 1.2 : 1)
      beats.push([at, length, opening[v[0]] ?? 0.7])
      at += length
    }
    // The lips meet between words.
    at += 0.05
  }
  const end = at + 0.15
  let i = 0
  return (time) => {
    if (time < 0 || time >= end || !beats.length) return { open: 0, done: time >= end || !beats.length }
    if (beats[i][0] > time) i = 0
    while (i < beats.length - 1 && beats[i + 1][0] <= time) i++
    const [start, length, wide] = beats[i]
    const u = (time - start) / length
    return { open: u >= 0 && u <= 1 ? wide * (0.22 + 0.78 * Math.sin(Math.PI * u) ** 0.8) : 0, done: false }
  }
}
