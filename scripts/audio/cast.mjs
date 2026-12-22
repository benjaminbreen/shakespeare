// The voices of the game, and who has which.
//
// Every voice is synthetic. Each was asked for in words (`asked`) from
// Qwen3-TTS VoiceDesign, which made up a speaker. One reading was chosen (its
// words are in `said`), and every line of that voice is spoken in imitation
// of it by Qwen3-TTS Base. The readings are in voices/. No real person's
// voice was used. See README.md.
export const cast = {
  will: { take: 1 },
  carter: { take: 2, loud: 'A big rough London waterman of fifty with a broad Cockney accent' },
  lad: { take: 0, loud: 'A cheeky London apprentice of eighteen with a bright voice and a London working-class accent' },
  citizen: { take: 1, loud: 'A London shopkeeper of forty-five with a clear southern English accent' },
  gentle: { take: 1, loud: 'An English gentleman of thirty-five with a resonant voice and Received Pronunciation' },
  old: { take: 0, loud: 'An old Londoner of seventy with a cracked, reedy voice and a southern English accent' },
  old2: { take: 1, of: 'old' },
  smith: { take: 0, loud: 'A London blacksmith of thirty-five with a deep voice and a working-class London accent' },
  clerk: { take: 1, loud: 'A London scrivener of twenty-eight with a light, precise voice and a southern English accent' },
  porter: { take: 0, loud: 'A porter of forty with a broad Yorkshire accent and a warm low voice' },
  essex: { take: 0 },
  goodwife: { take: 0, loud: 'A London market trader, a woman of forty-five with a strong chest voice and a broad London accent' },
  maid: { take: 2, loud: 'A London maidservant of twenty with a clear bright voice and a London accent' },
  lady: { take: 0 },
  crone: { take: 2, loud: 'An old London widow of seventy with a cracked husky voice and a strong London accent' },
  wife: { take: 0, loud: 'A London shopkeeper’s wife of thirty-eight with a brisk clear voice and a southern English accent' },
  wench: { take: 1, loud: 'A London laundress of twenty-four with a low husky voice and a working-class London accent' },
  matron: { take: 1, loud: 'A woman of fifty-five from the West Country with a round warm voice and a Somerset accent' },
  queen: { take: 2 },
  child: { take: 2 },
  french: { take: 0 },
  spanish: { take: 1 },
  italian: { take: 1 },
}

const men = { artisan: ['smith', 'carter', 'citizen', 'porter', 'clerk'], poor: ['carter', 'porter', 'smith'], citizen: ['citizen', 'clerk', 'gentle'], gentle: ['gentle'], court: ['gentle'] }
const women = { artisan: ['goodwife', 'wife', 'wench', 'matron'], poor: ['wench', 'goodwife', 'matron'], citizen: ['wife', 'matron', 'goodwife'], gentle: ['lady'], court: ['lady'] }
const named = {
  'Elizabeth I': 'queen', 'Earl of Essex': 'essex', Colette: 'french', 'Inés': 'spanish', Marco: 'italian', Matteo: 'italian',
}
// A number from some words, the same every time.
const hash = (s) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.codePointAt(0)) >>> 0, 7)
const from = (list, seed) => list[hash(seed) % list.length]

// The voices that should record a line. A line that anyone in the street may
// say is recorded by a man and by a woman.
export function voicesFor(l) {
  if (named[l.who]) return [named[l.who]]
  // The two who talk by the arras in either great house.
  if (/household\.js words/.test(l.source)) return ['gentle', 'clerk']
  // A named person keeps one voice wherever they are met. Four people are
  // called Joan, so the place counts too.
  const seed = l.who ? l.who + '/' + l.source.split('/')[0] : l.text
  if (l.age === 'child') return ['child']
  const man = () => (l.age === 'young' && l.rank !== 'gentle' ? 'lad' : l.age === 'old' ? (l.who ? from(['old', 'old2'], seed) : 'old') : from(men[l.rank] || men.artisan, seed))
  const woman = () => (l.age === 'young' && l.rank !== 'gentle' ? (l.who ? from(['maid', 'wench'], seed) : 'maid') : l.age === 'old' ? 'crone' : from(women[l.rank] || women.artisan, seed))
  if (l.sex === 'm') return [man()]
  if (l.sex === 'f') return [woman()]
  return [man(), woman()]
}
