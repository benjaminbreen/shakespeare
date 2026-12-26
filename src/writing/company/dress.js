// Puts the clothes of a part (costumes.js) on whoever is cast in it. A player
// keeps their own face, hair, beard and build, whatever they have on.
import { Color } from 'three'
import { adorn } from '../../houses/costumes.js'
import { makePerson } from '../../players.js'
import { dressFor } from '../../players/outfitter.js'
import { random } from '../../players/random.js'
import { build, hoop, orb } from './furniture.js'
import { sheet } from '../../players/sculpt.js'
import { makeThing } from './props.js'

const { sin, cos, abs, max, min, PI } = Math
const fields = [
  'outfit', 'colors', 'apron', 'breeches', 'collar', 'hat', 'hatColor', 'shoes', 'wear', 'rank', 'under', 'outer', 'outerColor',
  'gear', 'sleeves', 'badge', 'carry', 'aid', 'facing', 'closed', 'hooded',
]
const hairs = { white: '#dcd3bf', grey: '#8f877a' }

// `props` is what the scene itself will put on them: a crown, or a cloak.
export function clothe(d, costume, props) {
  // Will leaves his bag in the tiring house.
  const out = { ...d, face: { ...d }, unladen: true }
  if (costume?.trade) {
    let seed = 7
    for (const ch of costume.id) seed = (seed * 31 + ch.charCodeAt(0)) % 99991
    Object.assign(out, dressFor({ ...d, female: costume.sex === 'f', job: costume.trade }, random(seed), { trade: costume.trade }), { carry: 'none', aid: 'none' })
  } else if (costume) {
    for (const k of fields) out[k] = costume[k]
    out.variant = costume.steel || costume.cut || 0
    Object.assign(out, costume.shape)
    // "Your straw-colour beard, your orange-tawny beard": beards were put on.
    if (costume.false) {
      out.face.hair = hairs[costume.false]
      if (!d.female) out.face.beard = 'full'
    }
  }
  if (costume) {
    out.female = costume.sex === 'f'
    // Hair the length of a man's shows under any cap, so a coif goes first.
    if (out.female && !d.female && out.hat === 'none') out.hat = 'coif'
  }
  if (props.crown) Object.assign(out, { hat: out.female && out.outfit !== 'gown' ? 'coif' : 'none', under: 'none' })
  if (props.coat) out.outer = 'none'
  return out
}

export function dressed(d, costume, props) {
  const profile = clothe(d, costume, props)
  const actor = makePerson(d.kind, d.slot, profile, true)
  const head = props.crown ? null : costume?.head
  if (costume && !costume.trade) {
    if (costume.halved) halve(actor, costume.colors[0], costume.halved)
    if (costume.like || costume.chain || costume.steel) adorn(actor, { ...costume, helmet: head === 'helmet', crown: head === 'crown' })
  }
  const crownAt = actor.eyeHeight / actor.height - actor.hip - actor.head.position.y + (profile.hat === 'none' ? 0.05 : 0.062)
  if (head === 'crown') {
    const crown = makeThing('crown')
    crown.position.set(0, crownAt + 0.012, -0.108)
    actor.head.add(crown)
  }
  if (head === 'coxcomb') actor.head.add(coxcomb(costume.colors[0], costume.halved))
  return Object.assign(actor, { crownAt })
}

// A coat, sleeves and hose of two colours, changed about from side to side.
function halve(actor, from, to) {
  const mesh = actor.root.getObjectByName('Costume')
  const { color, position, skinIndex } = mesh.geometry.attributes, { bones } = mesh.skeleton
  const a = new Color(from), b = new Color(to), c = new Color()
  const flat = a.clone().multiplyScalar(1 / max(a.r, a.g, a.b))
  const limb = new Map()
  for (const l of actor.limbs) {
    for (const part of [l.shoulder, l.elbow]) limb.set(bones.indexOf(part), l.d)
    for (const part of [l.thigh, l.knee]) limb.set(bones.indexOf(part), -l.d)
  }
  for (let i = 0; i < color.count; i++) {
    c.setRGB(color.getX(i), color.getY(i), color.getZ(i))
    const top = max(c.r, c.g, c.b)
    // Only the cloth, whatever the light on it: not the skin or the shoes.
    if (top < 1e-4 || abs(c.r / top - flat.r) + abs(c.g / top - flat.g) + abs(c.b / top - flat.b) > 0.12) continue
    const side = limb.get(skinIndex.getX(i)) ?? -Math.sign(position.getX(i))
    if (side < 0) color.setXYZ(i, (c.r * b.r) / a.r, (c.g * b.g) / a.g, (c.b * b.b) / a.b)
  }
  color.needsUpdate = true
}

// What goes on the fool's hood: a cock's comb along the crown, and an ass's ear
// with a bell on each side.
function coxcomb(one, two) {
  return build('coxcomb', (b) => {
    for (const s of [-1, 1]) {
      // The ear leans out and droops at the tip.
      const ear = (t) => [s * (0.07 + 0.15 * t), 0.2 + 0.13 * sin(t * 2.5) - 0.06 * t * t, -0.02 - 0.02 * t]
      sheet(b, 14, 12, (u, t) => {
        const [x, y, z] = ear(t), w = 0.05 * sin(PI * min(1, 0.2 + 0.8 * t)) ** 0.8 + 0.002, a = 2 * PI * u
        return [x + s * 0.3 * w * cos(a), y + 0.5 * w * cos(a), z + w * sin(a), 0.85 + 0.2 * cos(a)]
      }, s < 0 ? two : one, { wrap: true, reverse: s < 0 })
      const [x, y, z] = ear(1)
      orb(b, x + s * 0.006, y - 0.016, z, 0.03, 0.03, 0.03, 0xd8a94c, 'metal', 12)
      hoop(b, x + s * 0.006, y - 0.016, z, 0.0152, 0.0016, 0x8a6424, 'metal', [PI / 2, 0, 0], 16, 5)
    }
    // Five points of red cloth from the brow to the nape.
    const comb = (t, side) => {
      const a = -0.8 + 2.3 * t, r = 0.012 + 0.066 * (0.35 + 0.65 * abs(sin(PI * 5 * t))) * sin(PI * (0.08 + 0.84 * t)) * side
      return [0.093 + (0.138 + r) * cos(a), -(0.139 + r) * sin(a) - 0.016]
    }
    for (const s of [-1, 1])
      sheet(b, 60, 3, (u, v) => {
        const [y, z] = comb(u, v)
        return [s * 0.009 * (1 - v), y, z, 0.8 + 0.3 * v]
      }, 0xa32a1f, { reverse: s < 0 })
  })
}
