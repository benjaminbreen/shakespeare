// What somebody is like: five traits from 0 to 1, the "big five" that
// psychologists use. They are worked out from who the person is, so they are
// the same at every meeting and nothing is saved.
//
//   open     curious, fond of tales and new things
//   careful  orderly, keeps their hours and their word
//   lively   talks to anybody
//   kind     thinks well of people
//   uneasy   frets, and takes things to heart
const { max, min, imul } = Math
const clamp = (x, a, b) => max(a, min(b, x))

export function hash(text) {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) h = imul(h ^ text.charCodeAt(i), 0x01000193)
  h = imul(h ^ (h >>> 16), 0x85ebca6b)
  h = imul(h ^ (h >>> 13), 0xc2b2ae35)
  return (h ^ (h >>> 16)) >>> 0
}
export const chance = (text) => hash(text) / 4294967296

export const traits = ['open', 'careful', 'lively', 'kind', 'uneasy']
// The humour each person already has, which sets some of their lines.
const leanings = {
  proud: { kind: -0.14, uneasy: 0.05 },
  quick: { open: 0.12, lively: 0.08 },
  merry: { lively: 0.15, kind: 0.12, uneasy: -0.1 },
  bold: { lively: 0.1, uneasy: -0.15, kind: -0.05 },
  wry: { open: 0.1, kind: -0.05 },
}

export function natureOf({ id, name = '', humour, age = 30 }) {
  const who = id + '|' + name, out = {}
  for (const t of traits) {
    // Three throws, so that most people are near the middle.
    const thrown = (chance(who + t + 1) + chance(who + t + 2) + chance(who + t + 3)) / 3
    out[t] = 0.5 + (thrown - 0.5) * 1.5 + (leanings[humour]?.[t] || 0)
  }
  if (age > 50) (out.careful += 0.06), (out.open -= 0.06)
  if (age < 20) (out.careful -= 0.1), (out.open += 0.06)
  for (const t of traits) out[t] = clamp(out[t], 0.02, 0.98)
  return out
}

const words = {
  open: ['keeps to what they know and has no use for fancies', 'curious, and likes news, stories and new things'],
  careful: ['careless of time and money', 'careful, and keeps their hours and their word'],
  lively: ['says little to strangers', 'talks readily to anybody'],
  kind: ['hard to please and quick to suspect', 'good-natured and ready to think well of people'],
  uneasy: ['hard to upset', 'frets and takes things to heart'],
}
// The same in words, for the model that speaks for them.
export function temper(nature) {
  const said = traits
    .filter((t) => nature[t] < 0.36 || nature[t] > 0.64)
    .sort((a, b) => Math.abs(nature[b] - 0.5) - Math.abs(nature[a] - 0.5))
    .slice(0, 3)
    .map((t) => words[t][nature[t] > 0.5 ? 1 : 0])
  if (!said.length) return 'Even-tempered, with nothing marked about them.'
  const line = said.join('; ')
  return line[0].toUpperCase() + line.slice(1) + '.'
}
