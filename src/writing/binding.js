// Draw in page units so paper, cover and rules bend together at the gutter.
// Text stays in the DOM, independent of both the book texture and pixel ratio.
const HEIGHT = 720
const PAGE = 600
const painted = new WeakMap()
let grain

function randomStream(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

// The tile combines broad uneven patches of pulp, a close laid wire pattern,
// short rag fibres and fine tooth. The seed is stable across window resizes.
function texture() {
  if (grain) return grain
  const side = 352
  const tile = document.createElement('canvas')
  tile.width = tile.height = side
  const c = tile.getContext('2d')
  const pixels = c.createImageData(side, side)
  const data = pixels.data
  const rand = randomStream(1593)
  const density = new Float32Array(side * side)
  for (const [size, weight] of [
    [4, 10],
    [11, 9],
    [34, 10],
    [90, 8],
  ]) {
    const lattice = Float32Array.from({ length: size * size }, () => rand() - 0.5)
    for (let y = 0; y < side; y++) {
      const v = (y * size) / side
      const row = Math.floor(v)
      const a = row * size,
        b = ((row + 1) % size) * size
      const dy = v - row
      for (let x = 0; x < side; x++) {
        const u = (x * size) / side
        const j = Math.floor(u),
          next = (j + 1) % size,
          dx = u - j
        const top = lattice[a + j] * (1 - dx) + lattice[a + next] * dx
        const low = lattice[b + j] * (1 - dx) + lattice[b + next] * dx
        density[y * side + x] += ((1 - dy) * top + dy * low) * weight
      }
    }
  }
  for (let i = 0; i < density.length; i++) {
    const x = i % side,
      y = Math.floor(i / side)
    const wire = (x % 44 === 0 ? 4 : 0) + (y % 4 === 0 ? 3 : 0)
    const n = density[i] + (rand() - 0.5) * 24 + wire
    data[i * 4] = n > 0 ? 255 : 82
    data[i * 4 + 1] = n > 0 ? 249 : 32
    data[i * 4 + 2] = n > 0 ? 238 : 9
    data[i * 4 + 3] = Math.abs(n) * 1.45
  }
  c.putImageData(pixels, 0, 0)
  for (let i = 0; i < 1680; i++) {
    const x = rand() * side,
      y = rand() * side,
      a = rand() * Math.PI
    const dx = (1 + rand() * 7) * Math.cos(a),
      dy = (1 + rand() * 6) * Math.sin(a)
    c.strokeStyle = rand() < 0.53 ? 'rgba(93,43,12,.10)' : 'rgba(255,255,247,.24)'
    c.lineWidth = 0.3 + rand() * 0.9
    c.beginPath()
    c.moveTo(x, y)
    c.bezierCurveTo(
      x + dx * 0.3,
      y + dy * 0.3,
      x + dx * 0.7 + rand() * 3 - 1.5,
      y + dy * 0.6 + rand() * 4 - 2,
      x + dx,
      y + dy,
    )
    c.stroke()
  }
  grain = tile
  return grain
}
function wash(g, stops) {
  for (const [i, colour] of stops) g.addColorStop(i, colour)
  return g
}
function outline(c, path, colour, weight) {
  c.strokeStyle = colour
  c.lineWidth = weight
  c.stroke(path)
}
function impression(c, path, alpha, scale = 1) {
  c.save()
  c.clip(path)
  c.globalAlpha = alpha
  c.fillStyle = c.createPattern(texture(), 'repeat')
  c.scale(scale, scale)
  c.fillRect(0, 0, (2 * PAGE) / scale, HEIGHT / scale)
  c.restore()
}
function binding(c, width, single) {
  const line = (a, b, stops) => wash(c.createLinearGradient(0, a, 0, b), stops)
  const board = new Path2D()
  const inset = single ? 3 : 9
  board.moveTo(inset + 13, 11)
  board.quadraticCurveTo(inset, 11, inset, 25)
  board.lineTo(2, 695)
  board.quadraticCurveTo(1, 714, 17, 713)
  if (!single) {
    board.bezierCurveTo(330, 716, 512, 700, PAGE - 29, 714)
    board.bezierCurveTo(PAGE - 14, 719, PAGE + 14, 719, PAGE + 29, 714)
    board.bezierCurveTo(PAGE + 88, 700, width - 325, 716, width - 17, 713)
  } else board.lineTo(width - 17, 713)
  board.quadraticCurveTo(width - 1, 714, width - 2, 695)
  board.lineTo(width - inset, 25)
  board.quadraticCurveTo(width - inset, 11, width - inset - 13, 11)
  if (single) board.quadraticCurveTo(width * 0.5, 5, inset + 13, 11)
  else {
    board.bezierCurveTo(870, 8, 650, 3, PAGE + 37, 13)
    board.bezierCurveTo(PAGE + 14, 15, PAGE + 12, 22, PAGE, 24)
    board.bezierCurveTo(PAGE - 12, 22, PAGE - 14, 15, PAGE - 37, 13)
    board.bezierCurveTo(550, 3, 330, 8, inset + 13, 11)
  }
  board.closePath()
  c.fillStyle = line(9, 715, [
    [0, '#b26433'],
    [0.045, '#692810'],
    [0.4, '#421b12'],
    [0.96, '#351109'],
    [0.99, '#672814'],
    [1, '#280e06'],
  ])
  c.fill(board)
  impression(c, board, 0.98, 1.3)
  outline(c, board, '#2a0d07', 3.1)
  outline(
    c,
    board,
    line(12, 715, [
      [0, '#f8c37a'],
      [0.1, '#a36334'],
      [0.7, '#632915'],
      [1, '#ad562d'],
    ]),
    1.6,
  )
  for (let i = 0; i < 2; i++) {
    c.save()
    c.clip(board)
    if (i) {
      c.translate(width, 0)
      c.scale(-1, 1)
    }
    const bevel = single ? 16 : 27
    c.fillStyle = wash(c.createLinearGradient(2, 0, bevel, 0), [
      [0, '#ffce944d'],
      [0.17, '#f6883d5e'],
      [0.35, '#cf663629'],
      [0.52, '#380d0660'],
      [0.75, '#170205bf'],
      [1, '#17020500'],
    ])
    c.fillRect(2, 3, bevel, 710)
    c.restore()
  }
  if (!single) {
    c.save()
    c.clip(board)
    c.fillStyle = wash(c.createLinearGradient(PAGE - 80, 0, PAGE + 80, 0), [
      [0, '#12060200'],
      [0.34, '#160600d9'],
      [0.46, '#300907'],
      [0.5, '#150400'],
      [0.63, '#240700'],
      [1, '#15030000'],
    ])
    c.fillRect(PAGE - 80, 690, 160, 30)
    c.fillRect(PAGE - 80, 0, 160, 36)
    c.restore()
  }
}

// Each leaf starts and ends at the spine. The edge approaching the sewing
// dips down at the top and curls away from the boards at the bottom.
function pagePath(single, right, depth, margin = 0) {
  const p = new Path2D()
  const x = (single ? 15 : 32) - (single ? 6 : 14) * depth + (single ? 0.53 : 1) * margin
  const y = 6 + depth * 8 + margin
  const base = 689.5 + depth * 15 - margin
  const skew = single ? 1.4 : 5
  const r = margin ? 1.5 : 6
  const n = right ? 1.6 : 0
  if (single) {
    p.moveTo(PAGE - x, y + r)
    p.quadraticCurveTo(PAGE - x, y, PAGE - x - r, y)
    p.quadraticCurveTo(PAGE * 0.5, y - 3, x + r, y)
  } else {
    p.moveTo(PAGE, y + 17.6 - depth * 3)
    p.bezierCurveTo(PAGE - 15, y + 1.3, PAGE - 52, y - 5, PAGE - 127, y - 5)
    p.bezierCurveTo(331, y - 4 + n, 137, y - 0.2 + n, x + r, y)
  }
  p.quadraticCurveTo(x, y, x, y + r)
  p.bezierCurveTo(x - 0.7, 240, x - skew + 0.45, 557, x - skew, base - r)
  p.quadraticCurveTo(x - skew, base, x - skew + r, base)
  if (single) {
    p.quadraticCurveTo(PAGE / 2, base - 4, PAGE - x + skew - r, base)
    p.quadraticCurveTo(PAGE - x + skew, base, PAGE - x + skew, base - r)
    p.lineTo(PAGE - x, y + r)
    p.closePath()
  } else {
    p.bezierCurveTo(172, base + 2 - n, 325, base - 2.7, 470, base - 3.6)
    p.bezierCurveTo(545, base - 4, 576, base - 1, PAGE, base + 10.7)
  }
  return p
}
function leaves(c, single, right, dark) {
  const stops = dark
    ? [
        '#251710',
        '#614226',
        '#9e7540',
        '#4b351c',
        '#b38140',
        '#553a21',
        '#af864d',
        '#634828',
        '#b08c53',
        '#7a532c',
        '#cba567',
        '#81571e',
        '#b9995e',
        '#4e3018',
      ]
    : [
        '#361c0d',
        '#865126',
        '#d8a667',
        '#906239',
        '#dcab6d',
        '#9d6633',
        '#f0c085',
        '#9e703d',
        '#e7b772',
        '#b9864e',
        '#f8d49a',
        '#d89c5e',
        '#ffe6b5',
        '#bd873f',
      ]
  for (let i = 0; i < stops.length; i++) {
    const d = 1 - i / stops.length
    const leaf = pagePath(single, right, d)
    c.fillStyle = stops[i]
    c.fill(leaf)
  }
  const lower = pagePath(single, right, 1)
  c.save()
  c.clip(lower)
  c.fillStyle = wash(c.createLinearGradient(0, 656, 0, 710), [
    [0, '#44160000'],
    [0.6, '#44160000'],
    [0.7, '#391200a0'],
    [0.76, '#44160029'],
    [0.88, '#411c0490'],
    [1, '#0f0402d9'],
  ])
  c.fillRect(0, 658, PAGE, 64)
  if (!single) {
    c.fillStyle = wash(c.createLinearGradient(0, 0, PAGE, 0), [
      [0, '#2d0b0336'],
      [0.03, '#c18c4d50'],
      [0.13, '#d0944805'],
      [0.81, '#320a0116'],
      [0.87, '#ffd78e22'],
      [0.95, '#22120675'],
      [1, '#1a0901dd'],
    ])
    c.fillRect(0, 0, PAGE, HEIGHT)
  }
  c.restore()
}

function sheet(c, single, right, dark) {
  const p = pagePath(single, right, 0)
  c.save()
  c.clip(p)
  c.fillStyle = wash(
    c.createLinearGradient(0, 0, 0, 695),
    dark
      ? [
          [0, '#17283f'],
          [0.22, '#101e30'],
          [0.74, '#0d192a'],
          [1, '#132236'],
        ]
      : [
          [0, '#ffdfb0'],
          [0.04, '#fee5bc'],
          [0.45, '#ffeaca'],
          [0.78, '#ffe8c4'],
          [0.98, '#f9deb1'],
          [1, '#dcac70'],
        ],
  )
  c.fillRect(0, 0, PAGE, HEIGHT)
  // A shallow rise close to the outer edge catches the light.
  const roll = dark
    ? [
        [0, '#030913cc'],
        [0.025, '#05060783'],
        [0.06, '#efba6557'],
        [0.067, '#9da8c027'],
        [0.105, '#b4d4fe09'],
        [0.19, '#11161d01'],
      ]
    : [
        [0, '#592807dc'],
        [0.044, '#a96c2abd'],
        [0.056, '#e6b7775e'],
        [0.068, '#fff7dc85'],
        [0.1, '#fff9e532'],
        [0.2, '#ffe8ba00'],
      ]
  if (single) {
    const mirror = roll.map(([i, col]) => [i * 0.48, col])
    c.fillStyle = wash(c.createLinearGradient(0, 0, PAGE, 0), [
      ...mirror,
      ...mirror.map(([i, col]) => [1 - i, col]).reverse(),
    ])
  } else {
    const spine = dark
      ? [
          [0.76, '#15192700'],
          [0.86, '#9cc8ff0e'],
          [0.93, '#06091022'],
          [0.98, '#02050b80'],
          [1, '#010204fa'],
        ]
      : [
          [0.69, '#dca46600'],
          [0.83, '#fffadb2c'],
          [0.89, '#fff9dc55'],
          [0.938, '#ce874417'],
          [0.962, '#b673352f'],
          [0.989, '#96551e55'],
          [0.997, '#65320780'],
          [1, '#4b200ca6'],
        ]
    c.fillStyle = wash(c.createLinearGradient(0, 0, PAGE, 0), [...roll, ...spine])
  }
  c.fillRect(0, 0, PAGE, HEIGHT)
  if (!single) {
    for (const y of [20, 700]) {
      c.fillStyle = wash(c.createRadialGradient(PAGE, y, 0, PAGE, y, 76), [
        [0, dark ? '#00050f99' : '#4620007b'],
        [0.38, dark ? '#00000535' : '#9a541931'],
        [1, '#9f5f1f00'],
      ])
      c.fillRect(PAGE - 77, y - 77, 78, 154)
    }
  }
  impression(c, p, dark ? 0.275 : 0.415, 0.955)
  const rand = randomStream(right ? 47 : 33)
  for (let i = 0; i < 740; i++) {
    const x = rand() * PAGE,
      y = rand() * 700
    const age = x < 45 || y < 32 || y > 660
    c.fillStyle = dark ? (age ? '#c19b5f36' : '#dead6d18') : age ? '#9c492530' : '#99411816'
    c.beginPath()
    c.ellipse(x, y, rand() ** 3 * (age ? 2.1 : 1.4) + 0.06, rand() * 0.64, rand() * Math.PI, 0, Math.PI * 2)
    c.fill()
  }
  // Two type-high rules run across both leaves. Ink remains visible as it
  // descends into the fold and rises on the opposite page.
  for (const [inset, tone, w] of [
    [15, dark ? '#c5924c' : '#942d1f', 1.55],
    [19.6, dark ? '#9b4a38' : '#342114', 1.05],
  ]) {
    const rule = pagePath(single, right, 0, inset)
    c.save()
    c.translate(0, 0.8)
    outline(c, rule, dark ? '#000000aa' : '#fff6d9bf', w + 1)
    c.restore()
    outline(c, rule, tone, w)
  }
  c.restore()
  outline(c, p, dark ? '#c7924480' : '#fff0cbcb', 0.84)
}

export function paintBinding(canvas, { dark = false, single = false } = {}) {
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  const w = Math.round(canvas.clientWidth * dpr)
  const h = Math.round(canvas.clientHeight * dpr)
  if (!w || !h) return
  const signature = [w, h, dark, single].join('-')
  if (painted.get(canvas) === signature && canvas.width === w && canvas.height === h) return
  canvas.width = w
  canvas.height = h
  const width = single ? PAGE : PAGE * 2
  const c = canvas.getContext('2d')
  c.scale(w / width, h / HEIGHT)
  c.lineJoin = 'round'
  binding(c, width, single)
  for (const right of single ? [false] : [false, true]) {
    c.save()
    if (right) {
      c.translate(width, 0)
      c.scale(-1, 1)
    }
    leaves(c, single, right, dark)
    sheet(c, single, right, dark)
    c.restore()
  }
  if (!single) {
    c.fillStyle = dark ? '#0000098c' : '#40200c68'
    c.fillRect(PAGE - 0.46, 24, 0.92, 676)
  }
  painted.set(canvas, signature)
}
