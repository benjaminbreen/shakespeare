// Minutes from 1 October, Old Style. Exact hours and the distribution
// of staff are staging choices. See Windsor-court.md for the evidence.
export const day = 1440
export const octoberEvening = 12 * day + 18 * 60
const week = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const rides = new Set([11, 16, 20, 24, 30, 34])
export function hourName(m) {
  const h = Math.floor((m % day) / 60)
  return (h % 12 || 12) + ':' + String(m % 60).padStart(2, '0') + (h < 12 ? ' am' : ' pm')
}

export function timetable(n) {
  const sunday = n % 7 === 0
  const holy = sunday || n === 18 || n === 32
  const hunting = rides.has(n)
  const work = n >= 10 && n <= 39 && !holy && !hunting
  const events = []
  function duty(at, key, title, queen, notice) {
    events.push({ at, key, title, queen, notice })
  }
  duty(0, 'night', 'The night watch', null, 'An esquire keeps the chamber. The clean linen lies under lock.')
  duty(
    360,
    'linen',
    'Taking up the beds',
    null,
    'The chamberers fold the pallets. A maid carries out the used linen.',
  )
  duty(
    450,
    'dress',
    'At the wardrobe',
    null,
    'Pins, cuffs, the little case of jewels. A woman waits to take the key back.',
  )
  if (holy)
    duty(
      540,
      'chapel',
      'To chapel',
      null,
      'The way is kept clear for the Queen. Her women follow her out of the Presence Chamber.',
    )
  else
    duty(
      540,
      'petitions',
      'The Presence Chamber',
      'presence',
      'The usher takes the names of suitors. A place close to the chair is worth arriving early for.',
    )
  duty(
    630,
    'cloth',
    'Laying the cloth',
    null,
    'The first men bring the cloth. The salt and bread follow it. The guard waits with the first course.',
  )
  duty(
    660,
    'dinner',
    'The Queen’s dinner',
    null,
    'The yeomen bring the dishes into the Presence Chamber. Her women carry them within. She eats in private.',
  )
  if (work)
    duty(
      720,
      'translation',
      'The writing closet',
      'closet',
      'Boethius lies open. A signet clerk takes down the prose. The Queen writes out the verses herself.',
    )
  else if (hunting)
    duty(
      720,
      'ride',
      'Riding abroad',
      null,
      'The horses are gone. A groom waits in the yard with a spare rein.',
    )
  else
    duty(
      720,
      'letters',
      'Letters and petitions',
      'presence',
      'A gentleman of the chamber calls the names left over from the morning.',
    )
  duty(
    810,
    'air',
    'The Long Gallery',
    'window',
    'The last north window looks over the valley. A lady keeps the place beside the Queen.',
  )
  duty(
    960,
    'business',
    'Council business',
    'presence',
    n === 24
      ? 'A messenger waits for letters about the danger to Ostend.'
      : 'The clerks have brought their packets. Courtiers are trying to catch the Queen’s ear.',
  )
  duty(
    1020,
    'supper',
    'Supper',
    null,
    n === 13
      ? 'The Earl of Essex has private business after supper. Be in the gallery before six.'
      : 'Another service of plate. The carvers have surrendered the door to the women within.',
  )
  if (n === 13)
    duty(
      1080,
      'essex',
      'Essex and the Queen',
      'audience',
      'The Earl speaks for Francis Bacon. The two are beside the Clovis hanging in the Long Gallery.',
    )
  else
    duty(
      1080,
      'gallery',
      'After supper',
      'fire',
      'A few favourites have leave to remain. The watchman carries a light along the gallery.',
    )
  duty(
    1140,
    'music',
    'The evening music',
    'presence',
    n === 13
      ? 'Essex has gone. Listen to the two accounts now circulating in the gallery.'
      : 'The musicians have come to the outer chamber. The women put away the afternoon’s work.',
  )
  duty(
    1230,
    'withdraw',
    'The Queen withdraws',
    null,
    'The jewel case goes back under lock. One of the women checks the pallet.',
  )
  duty(
    1260,
    'night',
    'The All Night',
    null,
    'The esquires have charge of the chamber until morning. The watch changes at the gate.',
  )
  return events
}

export function serviceAt(minutes) {
  const n = Math.floor(minutes / day) + 1
  const now = minutes % day
  const list = timetable(n)
  const index = list.findLastIndex((q) => q.at <= now)
  const entry = list[index]
  return {
    ...entry,
    list,
    index,
    n,
    now,
    date:
      week[(n - 1) % 7] +
      ' ' +
      (n <= 31 ? n + ' October' : n <= 61 ? n - 31 + ' November' : '· Later in the year'),
    next: (n - 1) * day + (list[index + 1]?.at ?? day + 360),
    queen: n <= 31 ? entry.queen : null,
  }
}

// The letter tells us the points argued on Saturday and distinguishes
// a later audience. None of the speeches below is a transcription.
export const audience = [
  ['essex', 'Anthony Bacon set out to kiss your hand. His sickness overtook him on the road.'],
  ['queen', 'I am sorry for the man. I would know him better.'],
  ['essex', 'There is another Bacon whom you know. Give Francis the Attorney’s place.'],
  ['queen', 'His uncle would give him the second place. You would give him the first.'],
  ['essex', 'I would have you hear him plead before you reckon up his years.'],
  ['queen', 'You find Coke too young. Shall I mend that fault by taking a younger man?'],
  ['essex', 'Shall I carry my friend an answer?'],
  ['queen', 'Carry him my sorrow for his brother. For the place, you must come again.'],
]
