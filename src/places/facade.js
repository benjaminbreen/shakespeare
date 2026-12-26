// Helpers for work on the front of a house, in its own axes: x along the
// street wall, y up, +z into the street. Narrow painted fillets are faces,
// since projecting even the smallest nail as a box is expensive across a
// whole ward.
const { hypot } = Math

export function facade(b) {
  const plane = (x0, x1, y0, y1, z, c, material = 'wood', uv, shading) => {
    if (x1 <= x0 || y1 <= y0) return
    b.wall([x0, z], [x1, z], y0, y1, c, material, shading, uv)
  }
  function line(x, y, X, Y, z, w, col, material = 'wood') {
    const d = hypot(X - x, Y - y)
    if (d < 0.001) return
    const u = ((Y - y) * w * 0.5) / d,
      v = ((x - X) * w * 0.5) / d
    b.face(
      [x + u, y + v, z],
      [X + u, Y + v, z],
      [X - u, Y - v, z],
      [x - u, y - v, z],
      col,
      material,
      [d * 0.56, w * 1.5],
      [1, 0.98, 0.8, 0.84],
    )
  }
  const rect = (x, y, z, w, h, d, c, m = 'wood') =>
    b.box(x, y, z, w, h, d, c, null, m, m === 'wood' ? undefined : [w * 0.51, h * 0.83])
  return { plane, line, rect }
}
