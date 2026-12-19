// The board and the joinery are invented. Both leaves fold back onto the
// two narrow strips of wall between the jambs and the leaded windows.
const { PI, cos, sin } = Math
const iron = 0x322a24

// A small painted device, legible from the junction with Carter Lane.
// Use the sword, dark beard and gold nimbus to separate the figure from
// the blue ground. The same painting goes on both sides of the board.
export function headSign(g) {
  const gilt = '#f7c660',
    light = '#ffeba8',
    umber = '#472719'
  function fill(colour, d) {
    g.fillStyle = colour
    g.fill(new Path2D(d))
  }
  function stroke(colour, width, d) {
    g.strokeStyle = colour
    g.lineWidth = width
    g.stroke(new Path2D(d))
  }
  const circle = 'M-67 -39 A67 67 0 1 1 67 -39 A67 67 0 1 1 -67 -39'
  stroke(gilt, 7, circle)
  stroke(light, 1.4, circle)
  for (let i = 0; i < 45; i++) {
    const a = (i * PI * 2) / 45
    g.fillStyle = gilt
    g.fillRect(77 * sin(a) - 1.5, 77 * cos(a) - 40, 3, 3)
  }
  fill('#dbede4', 'M57 45 L78 -87 L92 -111 L94 -83 L72 47Z')
  fill('#86afbd', 'M66 43 L92 -111 L94 -83 L72 47Z')
  stroke(light, 2, 'M57 45 L78 -87 L92 -111')
  // Crimson mantle with a narrow border of gold thread.
  fill('#b44127', 'M-94 92 Q-95 48 -41 38 L15 -5 Q80 3 95 96 Q-2 117 -94 92')
  fill('#792d25', 'M8 102 Q31 65 54 39 Q41 65 36 81 L71 47 L47 104Z')
  fill('#ef7644', 'M61 24 Q80 42 88 78 L75 56 L76 67Z')
  fill('#ede0bf', 'M-46 41 L35 22 Q-7 71 -14 106 Q-58 104 -79 97Z')
  stroke(gilt, 6, 'M-6 101 Q10 44 56 21')
  stroke(light, 2, 'M-11 101 Q4 47 51 19')
  stroke(gilt, 8, 'M42 5 L98 16 M69 13 L61 62')
  // The face in profile. Lay the light side over the shadow, then draw
  // an arched brow and a few curls in the long beard.
  fill('#ae5f38', 'M-48 -28 Q-58 -77 -10 -85 Q40 -91 49 -42 L27 -4 L36 15 L-28 50 L-43 -8 L-59 -9Z')
  fill('#efb679', 'M-45 -19 Q-59 -76 -11 -81 Q19 -83 31 -48 L9 -38 L3 -10 L-37 13 L-43 -9 L-59 -9Z')
  fill('#ffe3a7', 'M-46 -46 Q-44 -76 -8 -77 L3 -60 L-31 -54 L-37 -38Z M-23 -20 L-5 -26 L-21 -7 L-35 -6Z')
  fill(umber, 'M-44 -39 Q-34 -47 -16 -34 L-34 -37 L-43 -32Z M-41 -29 L-25 -28 Q-43 -16 -41 -29')
  stroke('#90421f', 2, 'M-45 -30 L-56 -11 L-44 -10 M-37 -6 L-21 -9')
  fill(
    umber,
    'M-37 0 Q-5 0 1 -37 Q10 -67 36 -61 Q59 -46 36 -18 L25 -6 L31 9 L12 5 Q14 41 -10 41 Q-19 73 -61 82 L-52 60 Q-60 54 -50 32 L-47 13 L-58 12 Q-51 1 -37 0',
  )
  fill('#ce8250', 'M5 -29 Q13 -47 23 -34 Q29 -19 7 -12Z')
  stroke(umber, 2, 'M10 -30 Q19 -40 19 -31 L11 -22')
  stroke(
    '#d68e5a',
    3,
    'M-46 8 Q-34 -1 -17 9 M-42 21 Q-33 33 -46 47 M-3 -11 Q2 17 -13 28 M20 -52 Q44 -52 36 -34',
  )
  stroke(
    '#97603b',
    3,
    'M-26 16 Q-14 37 -43 66 M-33 19 Q-26 40 -35 44 M-3 8 Q-4 34 -25 43 M5 21 Q3 48 -35 59 M-11 15 Q-4 -5 -22 7',
  )
}

export function tavernDoor(b) {
  // The centre of the threshold has worn down a little beneath the feet.
  const sill = (u, edge) => {
    const x = 0.86 * u
    const height = 0.015 + 0.011 * u * u
    return [x, [-0.009, height, height, -0.019][edge], [-0.09, -0.056, 0.12, 0.18][edge]]
  }
  for (let j = 0; j < 3; j++)
    for (let i = -6; i < 6; i++) {
      const l = i / 6,
        r = (i + 1) / 6
      b.face(sill(l, j + 1), sill(r, j + 1), sill(r, j), sill(l, j), j === 1 ? 0xa46f41 : 0x815733)
    }
  for (const s of [-1, 1]) {
    b.cyl(s * 0.745, 0.024, 0.043, 0.016, 0.016, 0.007, iron, 8, null, 'metal')
    b.local(s * 0.864, 0, 0.19, -s * 0.105, () => {
      const planks = [0x6b3620, 0x733d24, 0x66341d, 0x744127, 0x6b3920]
      for (const [i, c] of planks.entries()) {
        const u = s * (i + 0.5) * 0.17
        b.box(u, 1.205, 0, 0.168, 2.205, 0.058, c, null, 'wood', [0.16, 1.6])
        b.box(u - 0.079, 1.206, 0.03, 0.007, 2.18, 0.006, 0x9a643a, null, 'wood')
      }
      for (const y of [0.366, 1.172, 2.01]) {
        b.box(s * 0.426, y, 0.047, 0.84, 0.135, 0.041, 0x4c2b1b, null, 'wood')
        if (y !== 1.172) {
          b.box(s * 0.327, y, 0.077, 0.656, 0.047, 0.016, iron, null, 'metal')
          b.box(s * 0.661, y, 0.077, 0.064, 0.064, 0.017, iron, [0, 0, PI / 4], 'metal')
          b.cyl(0, y, 0.033, 0.022, 0.022, 0.174, iron, 8, null, 'metal')
        }
        for (const u of [0.085, 0.255, 0.425, 0.595, 0.765])
          b.cyl(
            s * u,
            y,
            y === 1.172 || u > 0.7 ? 0.069 : 0.086,
            0.011,
            0.015,
            0.009,
            0x987958,
            6,
            [PI / 2, 0, 0],
            'metal',
          )
      }
      // A loose iron ring on the latch side.
      if (s < 0) {
        b.box(-0.722, 1.042, 0.042, 0.116, 0.116, 0.016, iron, [0, 0, PI / 4], 'metal')
        b.cyl(-0.722, 1.042, 0.069, 0.027, 0.024, 0.07, 0x816144, 8, [PI / 2, 0, 0], 'metal')
        const at = (i) => [-0.722 + 0.057 * sin((i * PI) / 8), 0.979 + 0.057 * cos((i * PI) / 8), 0.085]
        for (let i = 0; i < 16; i++) b.beam(at(i), at(i + 1), 0.012, 0.012, iron, 'metal')
      }
    })
  }
}
