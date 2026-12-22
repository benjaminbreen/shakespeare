// The voices of the game (scripts/audio/cast.mjs) and the people each one
// suits: whether a woman, and from what age to what age.
export const suits = {
  carter: [0, 30, 70], lad: [0, 13, 27], citizen: [0, 28, 66], gentle: [0, 22, 60], old: [0, 48, 99], old2: [0, 44, 99],
  smith: [0, 22, 56], clerk: [0, 18, 50], porter: [0, 24, 62], essex: [0, 18, 46], goodwife: [1, 28, 70], maid: [1, 13, 31],
  lady: [1, 18, 56], crone: [1, 46, 99], wife: [1, 24, 62], wench: [1, 16, 42], matron: [1, 34, 82], queen: [1, 58, 64],
  child: [0, 5, 12], french: [1, 18, 62], spanish: [1, 18, 62], italian: [0, 18, 66],
}
// Whether this voice would do for this person.
export function fits(voice, person) {
  const [woman, from, to] = suits[voice], d = person.d || person.profile || person, age = d.age ?? 35
  return !!d.female === !!woman && age >= from && age <= to
}
