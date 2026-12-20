// A series of horizontal cuts through an ear, from the lobe to the crown.
// The first three numbers are the height and the front and back limits.
// The rest are elevations across the visible side, in portrait units ×1000.
// Landmarks follow Hunter et al., Elements of Morphology, fig. 1.
// https://doi.org/10.1002/ajmg.a.32599
// prettier-ignore
const sections = [
  [-1.00, -9, -9,  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [-0.94,-19,  2,  0, 5, 7, 8, 9,10,10,10, 9, 9, 8, 6, 0],
  [-0.81,-25, 10,  0, 7,10,12,14,15,16,16,16,15,12, 9, 0],
  [-0.69,-26, 16,  0, 8,12,14,16,17,18,18,17,16,14,11, 0],
  [-0.56,-26, 20,  0, 8,12,12,13,16,18,18,16,14,14,12, 0],
  // The antitragus faces the tragus across a notch above the lobe.
  [-0.45,-27, 23,  0, 8,11,11, 8,14,19,19,15,12,15,14, 0],
  [-0.35,-28, 25,  0,10,15,13, 6, 9,14,17,18,11,14,17, 0],
  [-0.24,-29, 27,  0,11,18,16, 5, 4, 6,11,18,14,10,18, 0],
  [-0.12,-29, 29,  0,12,19,17, 5, 3, 4, 9,17,16,10,19, 0],
  [-0.01,-30, 31,  0, 9,13, 9, 6, 5, 7, 9,17,16, 9,19, 0],
  // The root of the helix folds into the bowl from the front.
  [ 0.10,-31, 33,  0,11,15,16,15,12, 9,11,18,15, 8,20, 0],
  [ 0.21,-32, 35,  0,15,18,14,11,10,11,14,18,13, 8,20, 0],
  // The antihelix forks around the shallow triangular hollow at the top.
  [ 0.32,-32, 36,  0,17,17,11,10,13,15,18,17,10, 7,20, 0],
  [ 0.42,-31, 37,  0,18,16, 8,14,16,15,17,17, 9, 8,20, 0],
  [ 0.53,-29, 37,  0,19,12,11,15,11, 6,10,17,10, 8,21, 0],
  [ 0.64,-26, 36,  0,20,13, 9,11, 9, 7,11,15,10,12,21, 0],
  [ 0.74,-22, 34,  0,19,16, 9, 7, 8, 9,11,13,11,16,21, 0],
  [ 0.83,-17, 32,  0,18,18,15,11, 8, 8, 9,11,15,18,19, 0],
  [ 0.91,-12, 29,  0,16,19,19,18,17,17,17,18,19,20,16, 0],
  [ 0.97, -6, 25,  0,10,13,15,16,17,17,17,16,15,13,10, 0],
  [ 1.00,  9, 10,  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
]

const street = sections.filter((_, i) => ![1, 4, 6, 9, 11, 14, 16, 18].includes(i))

// `out` runs from 0, an ear laid close against the head, to 1, one that
// stands a little proud of it.
export function pinna(panel, side, fine, cross, warm, height, out = 0.5) {
  const front = 12
  const back = 4
  const rows = fine ? sections : street
  let stud
  panel(
    front + back,
    rows.length - 1,
    (_, v, i, j) => {
      const row = rows[j],
        h = row[0]
      const t = i <= front ? i / front : 1 - (i - front) / back
      const across = row[1] + (row[2] - row[1]) * t
      // Curl the upper helix inward and let its root turn down into the bowl.
      const curl = (1 - h * h) * Math.exp(-(((h - 0.13) / 0.34) ** 2 + ((t - 0.28) / 0.23) ** 2))
      const level = 0.094 + height * h
      const y = level + 0.005 * curl
      let depth, shade
      if (i <= front) {
        depth = row[3 + i]
        // Amber through thin cartilage, deeper red down in the concha.
        shade = 0.4 + depth * 0.034
        if (h < -0.5 || h > 0.84) shade = 0.71 + depth * 0.018
        shade *= 1 - 0.58 * Math.exp(-(((h + 0.15) / 0.21) ** 2 + ((t - 0.373) / 0.143) ** 2))
      } else {
        // Turn the rim under and join the head behind the ear.
        depth = -(row[2] - row[1]) * 0.48 * Math.sin(Math.PI * t) * (1.48 - t)
        shade = 0.67
      }
      // The rim leans out from the head at the back and curves in again
      // over the top, so the crown of the ear is round, not a point.
      const top = Math.min(1, Math.max(0, (h - 0.45) / 0.55)) ** 2
      const lean = (0.1 + 0.2 * out) * (1 - 0.5 * top)
      const x = side * (cross(level)[0] + 0.0085 + 0.003 * out - 0.003 * top + (lean * across + (0.5 + 0.2 * out) * depth) / 1000)
      const z = 0.009 + (0.14 * depth - 1.03 * across) / 1000
      if (h === -0.69 && i === front / 2) stud = [x, y, z]
      return [x, y, z, warm, shade]
    },
    'base',
    side < 0,
    true,
  )
  return stud
}
