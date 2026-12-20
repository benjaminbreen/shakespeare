import { tau } from '../players/geometry.js'
import { sheet, rings } from '../players/sculpt.js'
import { kinds } from '../players/surface.js'

const { sin, cos, PI } = Math
const linen = 0xfff4d6,
  black = 0x282330

// Broad padded wings curve back down to the upper arm. The sewn strips
// run around the outside of the roll, clear of the elbow and wrist.
export function wing(b, d, side, large) {
  const wide = large ? 0.134 : d.variant === 4 ? 0.116 : 0.104
  const dark = d.variant === 4 ? d.colors[0] : black
  const braid = d.colors[3]
  const at = (u, v, pad = 0) => {
    const a = PI * u
    const t = 2.65 * v
    const r = wide * sin(t) ** 0.74 + pad
    const pleat = cos(a * 14) * sin(t)
    return [
      side * (r * sin(a) - 0.042 + 0.056 * v),
      (large ? 0.11 : 0.086) * cos(t) - 0.024 * cos(a) ** 2 * sin(t) + 0.004 * pleat,
      1.077 * r * cos(a),
      0.91 + 0.12 * pleat,
    ]
  }
  b.kind = kinds.velvet
  sheet(b, 42, 8, (u, v) => at(u, v), dark, { reverse: side > 0 })
  for (let i = 1; i < 7; i++) {
    sheet(b, 2, 8, (u, v) => at((i + 0.25 * (u - 0.5)) / 7, v, 0.002), braid)
  }
  for (const v of [0.82, 0.93]) sheet(b, 42, 1, (u, t) => at(u, v + 0.037 * t, 0.0026), braid)
}

// Embroidery sits just above a linen ground. Work the narrow stem and the
// paired leaves in black silk along the same path as the cloth underneath.
function vines(b, point, repetitions) {
  for (let i = 0; i < repetitions; i++) {
    const onStem = (v, offset = 0) => {
      const a = (tau / repetitions) * (i + 0.21 * sin(2 * tau * v) + offset)
      return point(a, 0.089 + 0.817 * v, 0.0028)
    }
    sheet(b, 1, 28, (u, v) => onStem(v, (u - 0.5) * 0.055), black)
    for (let j = 0; j < 4; j++) {
      const s = j % 2 ? -1 : 1
      sheet(
        b,
        2,
        6,
        (u, v) => onStem((j + 0.073 + 0.69 * v) / 4, s * (0.53 * v + (u - 0.5) * 0.265 * sin(PI * v))),
        black,
      )
    }
  }
}

export function blackwork(person, kit, lady) {
  const scale = [kit.arm, 1, kit.arm]
  if (!lady)
    kit.piece(person.spine, (b) => {
      b.kind = kinds.linen
      for (const side of [-1, 1]) {
        const at = (u, v, pad = 0) =>
          kit.onBody(
            side * (0.059 + 1.44 * u),
            0.524 - v * (0.121 - 0.073 * u + 0.013 * sin(7 * u)),
            0.027 + 0.007 * sin(PI * v) + pad,
          )
        const face = { reverse: side > 0 }
        sheet(b, 18, 9, (u, v) => at(u, v), linen, face)
        for (const f of [0.771, 0.921]) sheet(b, 18, 1, (u, v) => at(u, f + 0.044 * v, 0.002), black, face)
        sheet(b, 48, 1, (u, v) => at(u, 0.84 + 0.054 * sin(12 * PI * u) + 0.03 * v, 0.002), black, face)
      }
    })
  for (const { shoulder, elbow, d: side } of person.limbs) {
    if (lady)
      kit.piece(
        shoulder,
        (b) => {
          b.kind = kinds.linen
          const point = (a, t, pad = 0) => {
            const puff = sin(PI * t) ** 0.7
            const radius = 0.066 + 0.058 * puff + pad
            return [
              radius * sin(a) + side * (0.014 * puff - 0.015 * t ** 4),
              -0.254 + t * 0.322,
              radius * cos(a) * 1.09,
              0.907 + 0.057 * cos(11 * a),
            ]
          }
          sheet(b, 52, 21, (u, v) => point(tau * u, v), linen, { wrap: true })
          rings(
            b,
            36,
            [
              [0.063, 0.077, 0.083, -side * 0.013],
              [0.078, 0.059, 0.061, -side * 0.013],
              [0.089, 0, 0, -side * 0.031],
            ],
            person.profile.colors[0],
          )
          vines(b, point, 9)
          for (const f of [0.034, 0.936])
            sheet(b, 44, 1, (u, v) => point(tau * u, f + 0.029 * v, 0.004), black, { wrap: true })
        },
        scale,
      )
    kit.piece(
      elbow,
      (b) => {
        b.kind = kinds.linen
        const at = (a, v, pad = 0) => {
          const r = 0.047 + 0.019 * (1 - v) ** 3 + pad
          return [r * sin(a), -0.259 + 0.078 * v, r * cos(a) * 1.08, 0.93 + 0.081 * sin(a * 9)]
        }
        sheet(b, 36, 5, (u, v) => at(tau * u, v), linen, { wrap: true })
        for (const h of [0.03, 0.223, 0.82])
          sheet(b, 36, 1, (u, v) => at(tau * u, h + 0.062 * v, 0.0022), black, { wrap: true })
      },
      scale,
    )
  }
}
