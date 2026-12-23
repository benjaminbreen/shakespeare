// A pair of stocks: two boards one over the other between two posts, with
// four round holes for the ankles where they meet, a hinge at one end and a
// hasp at the other, and a low bench behind to sit on. It stands at the
// origin of the frame `b` is in, with its front to +z.
const { PI } = Math

export function stocks(b, { wide = 1.6, tone = 0x6e6152 } = {}) {
  const half = wide / 2, iron = 0x3a342f, worn = 0xb79a70
  for (const s of [-1, 1]) {
    b.box(s * (half - 0.02), 0.41, 0, 0.13, 0.98, 0.13, tone, null, 'wood')
    b.box(s * (half - 0.02), 0.92, 0, 0.1, 0.05, 0.1, tone, [0, PI / 4, 0], 'wood')
    // The bench.
    b.box(s * (half - 0.18), 0.11, -0.42, 0.06, 0.24, 0.24, tone, null, 'wood')
  }
  b.box(0, 0.255, -0.42, wide - 0.15, 0.05, 0.28, 0x85765f, null, 'wood')
  b.box(0, 0.225, 0, wide - 0.17, 0.19, 0.07, tone, null, 'wood')
  b.box(0, 0.418, 0, wide - 0.17, 0.18, 0.07, 0x7d6f5c, null, 'wood')
  const out = half * 0.64, near = half * 0.25
  for (const x of [-out, -near, near, out]) {
    // Pale and round at the edge, where they have been rubbed.
    b.cyl(x, 0.322, 0, 0.066, 0.066, 0.076, 0x8f7a5a, 20, [PI / 2, 0, 0], 'wood')
    b.cyl(x, 0.322, 0, 0.057, 0.057, 0.08, worn, 20, [PI / 2, 0, 0], 'wood')
    b.cyl(x, 0.322, 0, 0.046, 0.046, 0.084, 0x17110c, 20, [PI / 2, 0, 0], 'base')
  }
  // A strap hinge at one end; a hasp, a staple and a pin at the other.
  b.box(-half + 0.16, 0.42, 0.039, 0.045, 0.14, 0.008, iron, null, 'base')
  b.box(-half + 0.16, 0.22, 0.039, 0.045, 0.14, 0.008, iron, null, 'base')
  b.cyl(-half + 0.16, 0.322, 0.044, 0.012, 0.012, 0.05, iron, 8, [0, 0, PI / 2], 'base')
  b.box(half - 0.16, 0.33, 0.039, 0.04, 0.2, 0.008, iron, null, 'base')
  b.box(half - 0.16, 0.26, 0.052, 0.016, 0.04, 0.03, iron, null, 'base')
  b.rod([half - 0.19, 0.262, 0.058], [half - 0.12, 0.262, 0.058], 0.006, iron, 5)
}
