// What the painted swatches are painted with.
const { floor } = Math

export function stroke(g, x, y, u, v, c, w = 1) {
  g.strokeStyle = c
  g.lineWidth = w
  g.beginPath()
  g.moveTo(x, y)
  g.lineTo(u, v)
  g.stroke()
}
export function pigment(g, n, f, r) {
  const a = g.getImageData(0, 0, n, n),
    d = a.data
  for (let y = 0, i = 0; y < n; y++)
    for (let x = 0; x < n; x++, i += 4) {
      const k = f(x, y, r)
      d[i] += k * 1.04
      d[i + 1] += k
      d[i + 2] += k * 0.87
    }
  g.putImageData(a, 0, 0)
}
export function wave(r, n, sizes) {
  const v = sizes.map(([a, p]) => ({ a, p, mesh: Float32Array.from({ length: a * a }, () => r() - 0.5) }))
  const ease = (t) => t * t * (3 - 2 * t)
  const mix = (a, b, t) => a + (b - a) * t
  // A swatch is read once at every whole x and y, so each octave's place in
  // its grid is worked out once for a column and once for a row.
  for (const octave of v) {
    const { a } = octave
    octave.at = Int32Array.from({ length: n }, (_, x) => floor((a * x) / n))
    octave.ease = Float64Array.from({ length: n }, (_, x) => ease((a * x) / n - floor((a * x) / n)))
  }
  return (x, y) => {
    let sum = 0
    for (let o = 0; o < v.length; o++) {
      const octave = v[o],
        { a, p, mesh } = octave,
        i = octave.at[x],
        j = octave.at[y],
        s = octave.ease[x],
        t = octave.ease[y],
        b = (i + 1) % a,
        c = j * a,
        d = ((j + 1) % a) * a
      sum += p * mix(mix(mesh[c + i], mesh[c + b], s), mix(mesh[d + i], mesh[d + b], s), t)
    }
    return sum
  }
}
// Broad blots, middling ones and fine grain: how many to a side, and how strong.
export const octaves = [
  [3, 23],
  [8, 18],
  [20, 14],
  [55, 13],
  [146, 9],
]
