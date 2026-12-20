import { Frame } from '../places/craft.js'
import { rng } from '../motion.js'

// The collision and climbing surfaces come from the same boards as the model.
// Each ladder faces east. The last rung meets the front edge of the deck.
export const staging = [
  { x: -6.25, z: -35.62, w: 2.06, d: 4.16, top: 2.52 },
  { x: -6.25, z: 25.05, w: 2.04, d: 4.74, top: 2.52 },
  { x: 20.64, z: -116.6, w: 2.36, d: 4.38, top: 2.52 },
]
export const chests = [
  [-3.62, -29.4, 1.54, 0.84, 0.63],
  [-5.94, 19.75, 1.61, 0.92, 0.71],
  [5.94, -17.5, 1.35, 0.89, 0.65],
  [11.2, -98, 1.45, 0.94, 0.69],
  [19.2, -113.17, 1.33, 0.88, 0.59],
]
export const decks = staging.concat(chests.map(([x, z, w, d, top]) => ({ x, z, w, d, top })))
// What the City's scaffolds give agility.js: ladders to climb, chests to
// hurdle, and the boards to stand on.
export const scaffolding = { ladders: staging, hurdles: decks, course: { decks } }
const dark = 0x66351f,
  oak = 0xb86b37,
  heart = 0x8f4628,
  hemp = 0xc29256,
  iron = 0x392b27
export function scaffold({ root, land, blocks }) {
  const b = new Frame(root),
    r = rng(2227)
  for (const { x, z, w, d, top } of decks) {
    blocks.push({ x: x - w / 2, X: x + w / 2, z: z - d / 2, Z: z + d / 2, high: true, top })
    land.spot(x, z, w * 0.94, d * 0.95, 0.87)
    b.local(x, 0, z, 0, () => {
      const box = (x, y, z, a, h, l, c = oak, m = 'wood') => b.box(x, y, z, a, h, l, c, null, m)
      const W = w / 2,
        D = d / 2,
        L = top
      const slat = () => [0x98502a, 0xb46b40, 0xb56734, 0xd08b4c][Math.floor(r() * 4)]
      function chest(x, z, w, d, h) {
        b.local(x, 0, z, 0, () => {
          box(0, h / 2, 0, w - 0.04, h - 0.04, d - 0.04, dark)
          for (let j = 0; j < 5; j++)
            box(0, h - 0.021, d * ((j + 0.5) / 5 - 0.5), w, 0.042, d / 5 - 0.008, slat())
          for (let s of [-1, 1]) {
            for (let j = 0; j < 4; j++) {
              const y = (h * (j + 0.5)) / 4
              box(0, y, (s * (d - 0.03)) / 2, w, h / 4 - 0.008, 0.03, slat())
              box((s * (w - 0.022)) / 2, y, 0, 0.025, h / 4 - 0.012, d - 0.033, slat())
            }
            for (let u of [-1, 1]) {
              box(u * (w * 0.5 - 0.044), h / 2, (s * d) / 2, 0.075, h, 0.054, heart)
              box(u * 0.31 * w, h / 2, (s * d) / 2, 0.047, h, 0.02, iron, 'metal')
              for (const y of [0.065, h - 0.066])
                b.ball(u * 0.31 * w, y, s * (d / 2 + 0.01), 0.019, 0.018, 0.014, 0xac7c50, null, 4)
            }
            box(s * 0.31 * w, h + 0.002, 0, 0.046, 0.007, d, iron, 'metal')
            box(0, h * 0.55, s * (d * 0.5 + 0.009), 0.094, 0.13, 0.028, iron, 'metal')
          }
        })
      }
      if (top < 1) {
        chest(0, 0, w, d, top)
        return
      }
      for (let i = 0; i < 8; i++) {
        const u = ((i + 0.5) / 8 - 0.5) * w
        box(u, L - 0.042, 0, w / 8 - 0.01, 0.084, d, slat())
        for (const s of [-1, 1]) b.cyl(u, L, s * (D - 0.19), 0.014, 0.014, 0.006, iron, 6)
      }
      for (let dir of [-1, 1]) {
        const x = dir * (W - 0.123)
        box(x, L - 0.155, 0, 0.134, 0.17, d + 0.035, dark)
        for (let k = -1; k <= 1; k++) {
          const z = k * (D - 0.22)
          box(x, L * 0.48, z, 0.134, L * 0.96, 0.156, heart)
          box(x, 0.07, z, 0.245, 0.14, 0.269, dark)
          for (const y of [0.26, L - 0.31]) {
            for (let j = 0; j < 5; j++) box(x, y + j * 0.021, z, 0.184, 0.017, 0.185, hemp, 'cloth')
          }
          if (dir === 1) box(0, L - 0.264, z, w, 0.134, 0.134, oak)
        }
        for (const s of [-1, 1]) {
          b.beam([x, 0.37, 0], [x, L - 0.38, s * (D - 0.23)], 0.091, 0.091, oak)
          b.beam([x, L - 0.36, 0], [x, 0.35, s * (D - 0.23)], 0.077, 0.094, heart)
        }
        b.beam([dir * 0.38, 0.01, D + 0.46], [dir * 0.38, L + 0.51, D - 0.055], 0.091, 0.101, oak)
        for (const y of [0.14, L - 0.01, L + 0.33]) {
          const z = D + 0.46 - 0.17 * y
          for (let i = 0; i < 3; i++) box(dir * 0.38, y + 0.022 * i, z, 0.105, 0.02, 0.118, hemp, 'cloth')
        }
      }
      for (let j = 1; j <= 9; j++) box(0, j * 0.28, D + 0.46 - 0.0476 * j, 0.809, 0.06, 0.101, slat())
      // Bundles awaiting hoisting. Keep the deck and the ladder path open.
      chest(-0.13, -D + 0.675, w * 0.66, 0.88, 0.86)
      chest(0.05, -D + 1.71, w * 0.69, 1.05, 1.18)
      chest(0.08, -D + 2.89, w * 0.7, 1.12, 0.7)
    })
  }
  b.complete()
}
