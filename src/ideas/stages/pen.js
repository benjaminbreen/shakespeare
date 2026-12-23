// Where Will can stand to see one of a flock or a herd (beasts.js), and
// whether the rest can be seen past it. looks.js asks this before a look is
// offered, so there is nothing here but sums.
const { sin, cos, PI, max, min, abs, atan2, hypot } = Math

// Where to stand in the pen with one of them. A bearing from her is good if
// there is room on it and none of the others is on it; `behind` asks for some
// of them to be seen past her, to the left of the picture if they can be, or
// ('left') only there. Without a pen he can stand anywhere. `light` is where the sun is, [x, z]: better at his back
// than in his eyes. Returns { bearing, room, seen }.
export const eyeEdge = 0.32
export function stand(b, behind = false, light = null) {
  const others = (b.mates || []).filter((o) => o !== b && !o.off && hypot(o.x - b.x, o.z - b.z) < 6)
  // A pig is as long as she is and stands loose about the street.
  const wide = b.kind === 'pig' ? 1.25 : 0.75, far = b.kind === 'pig' ? 3.2 : 2.6
  const pen = b.pen && b.kind === 'sheep' ? b.pen : null
  let best = null
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * PI * 2, dx = sin(a), dz = cos(a)
    let room = far
    if (pen) room = min(room, dx > 0.01 ? (pen[1] + eyeEdge - b.x) / dx : dx < -0.01 ? (pen[0] - eyeEdge - b.x) / dx : 9, dz > 0.01 ? (pen[3] + eyeEdge - b.z) / dz : dz < -0.01 ? (pen[2] - eyeEdge - b.z) / dz : 9)
    let score = min(1, room / 2.2) + (light ? 0.25 * (dx * light[0] + dz * light[1]) : 0), seen = 0
    for (const o of others) {
      const x = o.x - b.x, z = o.z - b.z, along = x * dx + z * dz, side = x * dz - z * dx
      // Between her and him.
      if (along > -0.1 && along < room + 0.3 && abs(side) < wide) score -= 1.2 * (1 - max(0, abs(side) - wide + 0.4) / 0.4)
      // Close beside her on the right, it would be under the words.
      if (along > -1.6 && along <= 0.1 && side > 0.15 && side < 1.3) score -= 0.3
      // Past her: how far round from her, as he sees it, left being below 0.
      const round = atan2(side, room - along)
      if (behind === 'left') seen += along < 0.2 && round > -0.36 && round < -0.09 ? 1 : 0
      else if (along < -0.35 && round > -0.28 && round < 0.24 && abs(round) > 0.1) seen += round < 0 ? 1 : 0.6
    }
    if (behind) score += seen ? 0.7 + 0.1 * seen : -1
    if (!best || score > best.score) best = { bearing: a, room, seen, score }
  }
  return best
}
// There is open ground round him: he is not in among the posts of a stall.
export const inTheOpen = ({ beast: b }) => {
  if (!b?.free) return true
  let n = 0
  for (let i = 0; i < 24; i++) if (b.free(b.x + sin(i * PI / 6) * (i < 12 ? 0.8 : 1.5), b.z + cos(i * PI / 6) * (i < 12 ? 0.8 : 1.5))) n++
  return n > 17
}
// She is one of several, and they can be got into one picture.
export const among = (m, where = true) => !!m.beast?.mates && stand(m.beast, where).seen > 0
