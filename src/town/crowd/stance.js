// How someone of the crowd stands with nothing in their hands: which of the
// resting postures of the close figures (src/players/posture.js) is theirs.
// It is set on their profile as `stance`, which the close figure keeps to as
// well, so the hands stay where they are when one drawing takes over from
// the other.
export const stances = {
  man: ['clasp', 'cross', 'belt', 'hip', 'behind', 'hilt', 'oneBelt'],
  woman: ['clasp', 'wrist', 'hip', 'cross', 'bothHips'],
}

function choices({ female, age = 30, outer = 'none', outfit, gear, rank }) {
  // A long cloak or a gown closes over the arms.
  const wrapped = outer === 'longcloak' || outer === 'gown'
  const better = rank === 'gentry' || rank === 'merchant'
  if (age < 13) return female ? ['clasp', 'clasp', 'hip'] : ['clasp', 'behind', 'behind', 'oneBelt']
  if (female) return wrapped || better || outfit === 'gown' ? ['clasp', 'clasp', 'wrist'] : ['clasp', 'wrist', 'hip', 'cross', 'bothHips']
  if (wrapped) return ['clasp', 'belt']
  if (gear === 'sword') return ['hilt', 'hilt', 'oneBelt']
  if (outer === 'cloak') return ['belt', 'oneBelt', 'clasp', 'cross']
  if (better) return ['behind', 'belt', 'hip', 'cross']
  if (age > 58) return ['clasp', 'behind']
  return ['cross', 'belt', 'hip', 'oneBelt', 'behind', 'cross', 'clasp']
}
export function stanceOf(d, chance) {
  if (d.stance && stances[d.female ? 'woman' : 'man'].includes(d.stance)) return d.stance
  const list = choices(d)
  return list[Math.floor(chance * list.length) % list.length]
}
