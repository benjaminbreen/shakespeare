// Physical properties belong to the thing. A builder chooses which
// pieces are loose. Scenery, fitted furniture and secured loads stay
// in the existing static batches and have no simulation cost.
import { wares } from './catalogue.js'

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
}
