// An object belongs to a person or a piece of furniture for the whole day.
// Use a separate roll for each owner. Culling a figure or entering a shop
// never rerolls the belongings of its neighbours.
import { rng } from '../motion.js'
import { stolen } from '../writing/ledger.js'
import { yardDecks, deskBook, hiddenBook, boxedBook } from './route.js'

const { floor, abs, sin, cos, min, max, hypot, PI } = Math
export function lot(...parts) {
  let n = 2166136261
  for (const c of parts.join('|')) n = Math.imul(n ^ c.charCodeAt(0), 16777619)
  n ^= n >>> 16
  n = Math.imul(n, 0x85ebca6b)
  return (n ^ (n >>> 13)) >>> 0
}

const pick = (r, list) => list[floor(r() * list.length)]
const plays = [
  [
    'The Widow’s Second Wedding',
    'Enter the bride, in mourning. She gives the bridegroom a ring. “My husband lent it thee. Thou mightst at least have waited till the earth was off it.”',
    'marriage ghost comedy',
    'A widow recognises her husband’s ring on the hand of the man who comes to woo her.',
  ],
  [
    'A King by Candlelight',
    'The boy that snuffs the candles tries the crown. A messenger kneels to him in the dark. The boy, after a pause, bids him go on.',
    'king disguise court',
    'An errand meant for the king falls to the boy who lights the hall.',
  ],
  [
    'The Salt Wife',
    '“I knew the sea would bring him home again.” She empties the last of the salt out of the barrel. A silver buckle falls upon the boards.',
    'sea loss tragedy',
    'A woman suspects the ship that brings her salt has sunk her husband’s boat.',
  ],
  [
    'The Understudy',
    'Enter the hangman’s boy, who plays the prince. He measures the prince’s neck for a collar. His father takes the string.',
    'theatre execution court',
    'A boy plays a prince whom his father is employed to hang.',
  ],
  [
    'The Deaf Scrivener',
    '“I never heard a word against my lord.” He sands the page and blows upon it. “What I have read is quite another matter.”',
    'letter conspiracy court',
    'A deaf clerk must swear he never heard of a plot he has copied out twice.',
  ],
  [
    'The Wooden Horse',
    'A carpenter enters with a hobbyhorse under his arm. The siege has lasted so long that a child born within the walls rides it out.',
    'war child disguise',
    'Two children on opposite sides of a siege share the same wooden horse.',
  ],
  [
    'The Second Grave',
    'The sexton will have double pay. “Once to put him in, sir, and once to run after him.”',
    'ghost money comedy',
    'A sexton must account for an empty grave at the wedding of the dead man.',
  ],
  [
    'The Glass House',
    'The queen sees her son at supper in the looking glass. When she turns to the table, his chair is laid with a knife and nothing else.',
    'ghost court death',
    'A prince appears in every mirror in the palace except his own.',
  ],
]
const letters = [
  [
    'A very short will',
    'To the son that called me father, my house. To the son that called me by my name, the keys.',
    'inheritance family',
  ],
  [
    'A tailor’s bill',
    'For turning my lord’s coat twice in one week, nothing. I was glad to see which side would wear the longer.',
    'court wit money',
  ],
  [
    'Under the wax',
    'Keep the seal warm in your hand. The name upon it is worth more to us than the letter.',
    'secret letter',
  ],
  [
    'A warrant in two hands',
    'Below the order to take the bearer alive, another hand has added, “He cannot read.”',
    'conspiracy revenge',
  ],
  [
    'The extra place',
    'Lay a knife for my brother every evening. He has been dead a month, but the creditors do not know it.',
    'family money disguise',
  ],
  [
    'The river stairs',
    'Send the empty boat back by daylight. Let the neighbours count the passengers.',
    'sea escape',
  ],
  [
    'An actor’s debt',
    'I can pay you on Friday if the new play takes. If it does not, you may have my share of the thunder.',
    'theatre debt comedy',
  ],
  [
    'A baker’s account',
    'Five loaves delivered to the prison. Six fetched out. Put the sixth by for his mother.',
    'bread death',
  ],
]
const articles = {
  purse: ['leather purse', 'drawstring purse', 'purse of small change'],
  ring: ['seal ring', 'garnet ring', 'mourning ring'],
  silk: ['silk ribbon', 'folded silk', 'embroidered cuff'],
  book: ['playbook', 'players’ parts', 'unfinished play'],
  letter: ['sealed letter', 'private papers', 'folded note'],
  key: ['brass key'],
}
export function prize(seed, kind, owner, place, fine = false) {
  const r = rng(seed)
  const label = pick(r, articles[kind])
  const base = { purse: 2, ring: 6, silk: 3 }[kind]
  const pence = base ? base + floor(r() * (fine ? 8 : 4)) : 0
  const prize = { kind, label, pence, seed, owner, place }
  if (kind === 'book' || kind === 'letter') {
    const book = kind === 'book'
    const list = book ? plays : letters
    const i = floor(r() * list.length)
    const [title, text, tags, conflict] = list[i]
    const id = book && i < 3 ? 'magpie-' + i : 'lift-' + kind + '-' + i
    prize.entry = {
      id,
      title,
      text,
      kind: book ? 'packet' : 'text',
      place,
      source: 'Imagined ' + (book ? 'play' : 'letter') + ' · ' + owner,
      tags: [...tags.split(' '), 'stolen'],
      rarity: book ? 'rare' : 'common',
    }
    if (book) prize.entry.packet = { title, conflict, setting: place, scene: text }
  }
  return prize
}

export function belongings(seed, owner, job, place) {
  const r = rng(seed)
  const fine = /gentle|court|silk|mercer|gold|velvet|jewel|wardrobe|prince/i.test(job)
  const literate = /play|book|poet|clerk|print|scholar|stationer|actor|writer|secretary/i.test(job)
  if (r() < (fine || literate ? 0.12 : 0.31)) return null
  const kind = pick(
    r,
    literate
      ? ['book', 'letter', 'letter', 'purse', 'book']
      : fine
        ? ['ring', 'silk', 'letter', 'purse', 'ring']
        : ['purse', 'purse', 'silk', 'letter', 'purse'],
  )
  return prize(seed, kind, owner, place, fine)
}

// Sample the outer strip of a real table. There has to be room on the
// floor beside the chosen end, including space for both of Will's feet.
export function tables(surfaces, seed, place, allows) {
  const list = []
  for (const [i, { x, y, z, w, d, a, trade }] of surfaces.entries()) {
    const id = 'table-' + i,
      n = lot(seed, id),
      r = rng(n)
    const c = cos(a),
      s = sin(a)
    const position = (u, v) => ({ x: x + c * u + s * v, y, z: z - s * u + c * v })
    const start = floor(r() * 4)
    for (let j = 0; j < 8; j++) {
      const side = (start + j) % 4
      const sideX = side % 2 === 1,
        sign = side > 1 ? -1 : 1
      const across = (r() - 0.5) * ((sideX ? d : w) - 0.44)
      const at = (margin) =>
        sideX ? position(sign * (w / 2 + margin), across) : position(across, sign * (d / 2 + margin))
      const foot = at(0.56)
      if (!allows(foot.x, foot.z, y)) continue
      const point = at(-0.199)
      const kind = pick(
        r,
        /mercer|weaver/.test(trade)
          ? ['silk', 'purse', 'silk', 'letter']
          : /stationer|book|greyhound/.test(trade)
            ? ['book', 'book', 'letter']
            : ['letter', 'book', 'purse', 'ring', 'silk'],
      )
      list.push({ id, point, foot, item: prize(n, kind, trade, place, true) })
      break
    }
  }
  return list
}

export function onBoards(decks, seed, place) {
  return decks.map((b, i) => {
    const id = 'board-' + i,
      n = lot(seed, id),
      r = rng(n)
    const point = { x: b.x + (r() - 0.5) * (b.w - 0.6), z: b.z + (r() - 0.5) * (b.d - 0.74), y: b.top }
    return {
      id,
      point,
      deck: b.name || 'scaffold',
      item: prize(n, pick(r, ['letter', 'purse', 'silk', 'book']), place, place),
    }
  })
}

// The inn has several lodgers at once. A chest can reward the climb,
// but a key is never required to come away with something.
export function lodgings(seed, lastOwner, lastDesk) {
  const r = rng(seed),
    place = 'The Magpie'
  const players = ['Edmund Rooke', 'Kit Talbot', 'Nell Wren', 'Gregory Pike', 'Humphrey Crow']
  let owner = pick(r, players)
  if (owner === lastOwner) owner = players[(players.indexOf(owner) + 1) % players.length]
  const boxed = r() < 0.65
  const desk = {
    id: 'desk',
    point: boxed ? boxedBook : deskBook,
    boxed,
    item: prize(lot(seed, 'desk'), boxed || r() < 0.62 ? 'book' : 'letter', owner, place, true),
  }
  if (boxed && r() < 0.42) desk.item.entry = { ...stolen, place, source: 'Imagined play · ' + owner }
  // Do not advance the room's random stream when changing the text.
  if (desk.item.entry.id === lastDesk) {
    desk.item = prize(lot(seed, 'other'), desk.item.kind, owner, place, true)
    if (desk.item.entry.id === lastDesk) {
      desk.item = prize(lot(seed, 'play'), 'book', owner, place, true)
      desk.item.entry = { ...stolen, place, source: 'Imagined play · ' + owner }
    }
  }
  const cloth = {
    id: 'cloth',
    point: { ...hiddenBook, x: 2.76 + r() * 1.38 },
    cloth: true,
    item: prize(
      lot(seed, 'cloth'),
      desk.item.kind === 'letter' ? 'book' : pick(r, ['letter', 'ring', 'purse']),
      owner,
      place,
      true,
    ),
  }
  const deck = (name) => yardDecks.find((d) => d.name === name)
  const candidates = ['bales', 'stage', 'awning', 'gallery']
  const extra = [deck(candidates.splice(floor(r() * candidates.length), 1)[0]), deck(pick(r, candidates))]
  const spots = [desk, cloth, ...onBoards(extra, seed, place)]
  if (boxed) {
    const g = deck('gallery')
    const side = r() < 0.48,
      dir = r() < 0.5 ? -1 : 1
    const point = {
      x: side ? dir * (g.w / 2 + 0.1) : dir * (0.88 + r() * 1.54),
      y: g.top - 0.19,
      z: side ? g.z + (r() - 0.5) * 1.25 : g.z + g.d / 2 + 0.1,
    }
    spots.push({
      id: 'key',
      point,
      edge: g.name,
      angle: side ? (dir * PI) / 2 : 0,
      item: prize(lot(seed, 'key'), 'key', owner, place),
    })
  }
  return { spots, owner, boxed, seed }
}

// Sight stops at solid walls, cloth and high boards. Do not let door
// lintels cast a blind strip across the threshold.
export function clearLine(a, b, blocks) {
  const dx = b.x - a.x,
    dz = b.z - a.z
  for (const w of blocks) {
    if (!w.high || w.high === 'lintel' || w.off) continue
    if (w.X < min(a.x, b.x) || w.x > max(a.x, b.x) || w.Z < min(a.z, b.z) || w.z > max(a.z, b.z)) continue
    if (w.parts) {
      if (!clearLine(a, b, w.parts)) return false
      continue
    }
    let near = 0,
      far = 1
    if (abs(dx) > 1e-7) {
      const u = (w.x - a.x) / dx,
        v = (w.X - a.x) / dx
      near = max(near, min(u, v))
      far = min(far, max(u, v))
    }
    if (abs(dz) > 1e-7) {
      const u = (w.z - a.z) / dz,
        v = (w.Z - a.z) / dz
      near = max(near, min(u, v))
      far = min(far, max(u, v))
    }
    if (near > far) continue
    if (w.top && a.y + (b.y - a.y) * (b.y > a.y ? near : far) > w.top + 0.04) continue
    return false
  }
  return true
}

export function attention(from, yaw, target, range, occupied = false) {
  const x = target.x - from.x,
    z = target.z - from.z,
    d = hypot(x, z)
  if (d >= range || abs(from.y - target.y) > 2.35) return 0
  const dot = (x * sin(yaw) + z * cos(yaw)) / max(0.001, d)
  if (dot < (occupied ? 0.73 : 0.28) && d > 0.52) return 0
  return min(1, max(0.32, (dot - 0.18) * 1.5)) * min(1, (range - d) / 1.65)
}
