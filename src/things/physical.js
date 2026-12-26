// Physical properties belong to the thing. A builder chooses which
// pieces are loose. Scenery, fitted furniture and secured loads stay
// in the existing static batches and have no simulation cost.
import { wares, loose as street } from './catalogue.js'

// Mass is relative to an adult. The coefficients below model partly
// filled containers. Friction is the deceleration on level ground.
export const physical = {
  barrel: {
    card: wares.cask,
    loose: { shape: 'round', mass: (r, h) => 8.2 * r * r * h, friction: 3.6, rock: true, brace: true, sound: 'cask' },
    carry: { name: 'barrel', radius: 0.233, mass: 0.29, tipSpeed: 2.25 },
  },
  crate: {
    card: wares.crate,
    loose: { shape: 'box', mass: (r, h) => 6.5 * r * r * h, friction: 5.6, brace: true, sound: 'crate' },
  },
  stool: {
    card: wares.stool,
    loose: { shape: 'round', mass: (r) => 0.062 + r * 0.16, friction: 6.4, spin: true, sound: 'wood' },
  },
  broom: { card: wares.besom, carry: { name: 'broom', radius: 0.101, grip: -0.308, length: 0.608, impulse: 0.52 } },
  club: { card: wares.cudgel, carry: { name: 'cudgel', radius: 0.061, grip: -0.274, length: 0.412, impulse: 1.92 } },
  pike: { card: wares.pike, carry: { name: 'pike', radius: 0.061, grip: -0.43, length: 1.175, impulse: 1.49 } },

  // Round things of the surveyed streets (src/london/loose.js). They take
  // the rolling step in rolling.js: `roll` names the body ('drum' for a
  // cask or pail that stands or lies, 'ball', 'bowl', 'pin'). `rolling` is
  // the resistance in m/s² on stone, `slide` the deceleration of a skid
  // along a lying axis, `bounce` the restitution against walls and each
  // other, `tip` the change of speed in m/s that knocks an upright body over.
  cask: {
    card: wares.cask,
    loose: { shape: 'round', mass: (r, h) => 8.2 * r * r * h, friction: 3.6, rock: true, brace: true, sound: 'cask',
      roll: 'drum', rolling: 0.16, slide: 4.4, bounce: 0.22, tip: 2.6, floats: true },
  },
  pail: {
    card: street.pail,
    loose: { shape: 'round', mass: (r, h) => 0.02 + 2.2 * r * r * h, friction: 4.8, rock: true, sound: 'wood',
      roll: 'drum', rolling: 0.9, slide: 4.8, bounce: 0.3, tip: 1.5, floats: true },
  },
  tub: {
    card: street.tub,
    loose: { shape: 'round', mass: (r, h) => 0.04 + 3.5 * r * r * h, friction: 5.6, rock: true, sound: 'wood' },
  },
  basket: {
    card: street.basket,
    loose: { shape: 'round', mass: (r, h) => 0.03 + 2.6 * r * r * h, friction: 5.2, rock: true, sound: 'crate',
      roll: 'drum', rolling: 1.6, slide: 5.4, bounce: 0.15, tip: 1.25, floats: true },
  },
  bale: {
    card: street.bale,
    loose: { shape: 'box', mass: (r, h) => 9.5 * r * r * h, friction: 7.4, brace: true, sound: 'crate' },
  },
  faggot: {
    card: street.faggot,
    loose: { shape: 'round', mass: (r, h) => 1.3 * r * r * h, friction: 6.2, spin: true, sound: 'wood',
      roll: 'drum', rolling: 2.6, slide: 5.6, bounce: 0.1, tip: 0, floats: true },
  },
  barrow: {
    card: street.barrow,
    loose: { shape: 'box', mass: () => 0.3, friction: 1.9, spin: true, brace: true, sound: 'crate' },
  },
  ball: {
    card: street.ball,
    loose: { shape: 'round', mass: () => 0.006, friction: 0.5, sound: 'thud',
      roll: 'ball', rolling: 1.15, bounce: 0.58, kick: 1.45, pop: 0.32, inertia: 0.6, floats: true },
    hand: { name: 'the football', throw: 9.5, lob: 4.2 },
  },
  apple: {
    card: street.apple,
    loose: { shape: 'round', mass: () => 0.0025, friction: 1.2, sound: 'bump',
      roll: 'ball', rolling: 1.1, bounce: 0.28, kick: 1.1, pop: 0.1, inertia: 0.71, floats: true },
    hand: { name: 'the apple', throw: 11, lob: 4, eat: true },
  },
  bowl: {
    card: street.bowl,
    loose: { shape: 'round', mass: () => 0.034, friction: 0.42, sound: 'wood',
      roll: 'bowl', rolling: 0.42, bounce: 0.72, bias: 0.11, kick: 1, pop: 0.04, inertia: 0.66, floats: true },
    hand: { name: 'a bowl', throw: 7.5, lob: 3.2, bowl: true },
  },
  jack: {
    card: street.jack,
    loose: { shape: 'round', mass: () => 0.008, friction: 0.6, sound: 'wood',
      roll: 'ball', rolling: 0.6, bounce: 0.6, kick: 1, pop: 0.04, inertia: 0.71, floats: true },
    hand: { name: 'the jack', throw: 8, lob: 3.2, bowl: true },
  },
  pin: {
    card: street.pin,
    loose: { shape: 'round', mass: () => 0.016, friction: 3.2, sound: 'wood',
      roll: 'pin', rolling: 1.4, slide: 3.4, bounce: 0.45, tip: 0.38, floats: true },
  },
}

// What people let fall from their hands (src/town/drops.js). `slab` bodies
// tumble and land on a face; the small round foods roll. All can be picked
// up and handed back.
const inHand = (name) => ({ name, throw: 6, lob: 3, quiet: true })
const tumbles = (name, more) => ({
  loose: { roll: 'slab', friction: 5, bounce: 0.24, rolling: 0.8, slide: 4.6, floats: true, sound: 'wood', ...more },
  hand: inHand(name),
})
const bounces = (name, more) => ({
  loose: { roll: 'ball', rolling: 1.2, bounce: 0.22, kick: 1, pop: 0.05, inertia: 0.7, floats: true, sound: 'bump', ...more },
  hand: inHand(name),
})
Object.assign(physical, {
  onion: bounces('the onion'),
  cabbage: bounces('the cabbage', { bounce: 0.14, rolling: 1.9 }),
  turnip: bounces('the turnip', { rolling: 1.6 }),
  egg: bounces('the egg', { bounce: 0, rolling: 1.8, floats: false }),
  orange: bounces('the orange'),
  tennis: bounces('the ball', { bounce: 0.6, rolling: 0.7, pop: 0.2 }),
  shard: tumbles('the piece', { bounce: 0.2, floats: false }),
  dropCard: tumbles('the card', { friction: 7, bounce: 0, drag: 4.2, sound: 'paper' }),
  dropBoard: tumbles('the board', { bounce: 0.26 }),
  dropBasket: tumbles('the basket', { bounce: 0.3, sound: 'crate', handle: true }),
  dropPail: tumbles('the pail', { rolling: 0.7, bounce: 0.3, handle: true }),
  dropBook: tumbles('the book', { friction: 6, bounce: 0.1, floats: false, sound: 'thud' }),
  dropPaper: tumbles('the ballad', { friction: 8, bounce: 0, drag: 3.2, sound: 'paper' }),
  dropCloth: tumbles('the cloth', { friction: 9, bounce: 0, drag: 2.4, sound: 'bump' }),
  dropLoaf: tumbles('the loaf', { bounce: 0.16, sound: 'thud' }),
  dropFish: tumbles('the fish', { friction: 6.5, bounce: 0.08, sound: 'bump' }),
  dropLantern: tumbles('the lantern', { floats: false, handle: true }),
  dropDish: tumbles('the dish', { rolling: 0.5, bounce: 0.36 }),
  dropStick: tumbles('the stick', { bounce: 0.3 }),
  dropBesom: tumbles('the besom'),
  dropCup: tumbles('the cup', { bounce: 0.4, floats: false }),
  dropJar: tumbles('the jar', { bounce: 0.2, floats: false }),
  dropPack: tumbles('the pack', { friction: 7, bounce: 0.08, sound: 'thud' }),
  dropBone: tumbles('the bone', { bounce: 0.3, floats: false }),
})

// Litter underfoot (src/london/loose/litter.js). `small` things are kicked
// along by Will and stepped over by everyone else: nobody walks round them.
const underfoot = (name, card, more) => {
  const kind = tumbles(name, { shape: 'round', mass: () => 0.0015, kick: 1.35, pop: 0.42, small: true, floats: false, ...more })
  return { card, loose: kind.loose, hand: { ...kind.hand, throw: 9, lob: 3.6, near: 0.8 } }
}
const rolled = (kind, mass) => {
  Object.assign(physical[kind].loose, { shape: 'round', mass: () => mass, small: true, kick: 1.25, pop: 0.12, friction: 1.2 })
  physical[kind].card = street[kind]
  Object.assign(physical[kind].hand, { throw: 9, lob: 3.6, near: 0.9 })
}
Object.assign(physical, {
  core: underfoot('the core', street.core, { floats: true, sound: 'bump', bounce: 0.2 }),
  shell: underfoot('the shell', street.shell, { bounce: 0.3 }),
  bone: underfoot('the bone', street.bone, { bounce: 0.3 }),
  crock: underfoot('the piece of pot', street.crock, { bounce: 0.24 }),
  leaf: underfoot('the leaf', street.leaf, { floats: true, friction: 8, bounce: 0, drag: 2.6, pop: 0.3, sound: 'bump' }),
  scrap: underfoot('the paper', street.scrap, { floats: true, friction: 8, bounce: 0, drag: 3.2, pop: 0.3, sound: 'paper' }),
  shoe: underfoot('the shoe', street.shoe, { friction: 6, bounce: 0.1, sound: 'thud', mass: () => 0.006 }),
  stone: underfoot('the stone', street.stone, { friction: 5, bounce: 0.22, sound: 'thud', mass: () => 0.012, kick: 1.1, pop: 0.2 }),
})
rolled('cabbage', 0.012)
rolled('turnip', 0.003)
