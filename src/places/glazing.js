// Two lights per sample. Keep glass and its lead in the existing facade
// batches, including the distant version of each street. Church tracery and
// other unmarked surfaces use plain diamonds at their own scale.
import { texture } from '../rose/fabric.js'
import { rng } from '../motion.js'

const diamond = 0, square = 1, hexagon = 2, clipped = 3, tall = 4, roundel = 5
const modest = [diamond, square, diamond, tall, diamond, square, diamond, tall]
const ordinary = [diamond, square, clipped, diamond, tall, hexagon, square, diamond]
const rich = [clipped, tall, diamond, roundel, hexagon, clipped, tall, roundel]

// Choose once per address, independently of the random draws for a house's
// shape, wares and tenants. The transom sits over a joint in the leadwork.
export function glazing(seed, fine, poor) {
  const hash = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b) >>> 0
  const kind = (fine ? rich : poor ? modest : ordinary)[hash >>> 29]
  return {
    kind,
    rail: [2 / 3, 0.6, 0.75, 2 / 3, 0.75, 2 / 3][kind],
    iron: (hash & 3) !== 0,
    left: (hash & 4) === 0,
    open: (hash & 24) === 8,
  }
}

// The V offset selects the leadwork. U remains available to the skyline
// batch for its existing lamp flag. Narrow fanlights crop the pattern.
export function paneUV(design, width, height, lights = Math.max(1, Math.round(width / 0.49))) {
  return [lights / 2, height < 0.86 || height > 1.8 ? height / 1.34 : 1, 64 + 16 * design.kind]
}

const w = 384, h = 512, border = 8
export const paneSample = `
  float tile = clamp(floor((vMapUv.y-63.)/16.),0.,5.);
  vec2 corner = vec2(mod(tile,3.),floor(tile/3.));
  vec2 pitch = vec2(${(w - 2 * border) / (3 * w)},${(h - 2 * border) / (2 * h)});
  vec2 paneCoord = corner/vec2(3.,2.)+vec2(${border / (3 * w)},${border / (2 * h)})+pitch*fract(vMapUv);
  vec3 panes = textureGrad(map, paneCoord, dFdx(vMapUv)*pitch, dFdy(vMapUv)*pitch).rgb;
`

// All shapes tile exactly, including the stagger of the hexagons. Paint
// through a narrow margin so the texture filter sees the same neighbour
// on each side of the join.
export function glassMap() {
  return texture(3 * w, 2 * h, (g) => {
    for (let kind = 0; kind < 6; kind++) {
      const x = (kind % 3) * w, y = (1 - Math.floor(kind / 3)) * h
      g.save()
      g.beginPath()
      g.rect(x, y, w, h)
      g.clip()
      g.translate(x + border, y + border)
      g.scale((w - 2 * border) / w, (h - 2 * border) / h)
      sheet(g, kind)
      g.restore()
    }
  })
}

function sheet(g, kind) {
  // Use the same tint on a quarry wrapping back round the sheet.
  function pane(x, y, outline, accent) {
    const X = Math.round((x + w) % w), Y = Math.round((y + h) % h)
    const r = rng((X * 83591 ^ Y * 57203 ^ kind * 49169) + 91247)
    r()
    const k = 90 + Math.floor(r() * 40)
    const blue = r() * 15 - 4, amber = r() * 12 - 5
    const dye = (light) => `rgb(${k + amber + light},${k + 10 + light},${k + blue + light})`
    const colour = g.createLinearGradient(x - 24, y - 35, x + 19, y + 42)
    colour.addColorStop(0, dye(8))
    colour.addColorStop(0.26 + 0.41 * r(), dye(-5))
    colour.addColorStop(1, dye(r() * 18 - 7))
    g.beginPath()
    for (const [u, v] of outline) g.lineTo(x + u, y + v)
    g.closePath()
    g.fillStyle = accent || colour
    g.fill()
    // The fine edge of light follows the bevel. Keep the centre of
    // each came dark, even in a window lit from the room behind it.
    g.lineWidth = 8
    g.strokeStyle = '#16181747'
    g.stroke()
    g.lineWidth = 5.5
    g.strokeStyle = '#d7d6b988'
    g.stroke()
    g.lineWidth = 3.8
    g.strokeStyle = '#282a27'
    g.stroke()
  }
  g.lineJoin = 'round'
  const rhomb = (a, b) => [[0, -b], [a, 0], [0, b], [-a, 0]]
  if (kind === diamond || kind === roundel) {
    const a = w / 12, b = h / 12
    for (let i = -1; i <= 13; i++)
      for (let j = -1; j <= 13; j++)
        if ((i + j) % 2 === 0) pane(i * a, j * b, rhomb(a, b))
    if (kind === roundel) for (const x of [w * 0.25, w * 0.75]) rosette(g, x, h / 6)
  } else if (kind === hexagon) {
    const a = w / 12, b = h / 12
    const shape = [[0, -b], [a, -b / 2], [a, b / 2], [0, b], [-a, b / 2], [-a, -b / 2]]
    for (let j = -1; j <= 9; j++)
      for (let i = -1; i <= 6; i++) pane((i * 2 + (j & 1)) * a, j * 1.5 * b, shape)
  } else {
    const nx = kind === tall ? 6 : 4, ny = kind === square ? 5 : kind === tall ? 4 : 6
    const a = w / (2 * nx), b = h / (2 * ny), cut = kind === clipped ? 17 : 0
    const shape = [[-a + cut, -b], [a - cut, -b], [a, -b + cut], [a, b - cut],
      [a - cut, b], [-a + cut, b], [-a, b - cut], [-a, -b + cut]]
    for (let i = -1; i <= nx; i++)
      for (let j = -1; j <= ny; j++) {
        pane((2 * i + 1) * a, (2 * j + 1) * b, shape)
        if (cut) pane(2 * i * a, 2 * j * b, rhomb(cut, cut), (i + j) % 2 ? '#516b63' : '#b89055')
      }
  }
}

// A small painted device in the top lights of a few finer houses.
function rosette(g, x, y) {
  g.save()
  g.translate(x, y)
  function ring(radius, colour, width) {
    g.beginPath()
    g.arc(0, 0, radius, 0, Math.PI * 2)
    g.fillStyle = colour
    g.fill()
    g.lineWidth = width
    g.strokeStyle = '#272620'
    g.stroke()
  }
  ring(44, '#b9975f', 4)
  ring(36, '#406061', 3)
  for (let i = 0; i < 6; i++) {
    g.rotate(Math.PI / 3)
    g.beginPath()
    g.ellipse(0, -17, 9, 14, 0, 0, Math.PI * 2)
    g.fillStyle = '#c4b381'
    g.fill()
    g.stroke()
  }
  ring(9, '#a15339', 3)
  g.restore()
}

// An iron opening light between two timber mullions. Some upper chambers
// have a leaf swung out from its hinge. A dark recess fills its old place.
// Thin straps and a catch share the frame batch even on the open leaf.
export function casement(design, x, y, z, w, h, lights, project, emit) {
  if (!design.iron || h < 1.05 || lights < 3) return
  const pitch = w / lights, width = pitch - 0.065
  if (width < 0.21 || width > 0.72) return
  const index = design.left ? 1 : lights - 2
  const u = x + pitch * (index + 0.5) - width / 2
  const lo = y + 0.039, hi = y + h * design.rail - 0.023
  // Only a bay has clearance for an outward swing. Flat lights can
  // meet the return of a neighbour's jetty at close street corners.
  const ajar = design.open && project && y > 2.85 && y < 5.2
  const hinge = design.left ? 0 : width
  const face = (l, r, a, b, off, c, uv) => {
    const at = (i, j) => [u + i - (ajar ? 0.28 * (i - hinge) : 0), j, z + off + (ajar ? Math.abs(i - hinge) * 0.694 : 0)]
    emit(at(l, a), at(r, a), at(r, b), at(l, b), c, uv)
  }
  if (ajar) {
    emit([u, lo, z + 0.012], [u + width, lo, z + 0.012], [u + width, hi, z + 0.012], [u, hi, z + 0.012], 0x231a12)
    face(0, width, lo, hi, 0.034, 0xbec7bc, [0.5, design.rail, 64 + 16 * design.kind])
  }
  const metal = 0x443a31
  for (const edge of [0, width]) face(edge - 0.012, edge + 0.012, lo, hi, 0.04, metal)
  for (const edge of [lo, hi]) face(0, width, edge - 0.013, edge + 0.013, 0.041, metal)
  const bar = (lo + hi) * 0.5, catchX = design.left ? width : 0
  face(0, width, bar - 0.007, bar + 0.007, 0.039, 0x413929)
  face(catchX - 0.016, catchX + 0.016, bar - 0.055, bar + 0.052, 0.048, 0xce9145)
  for (const edge of [lo + 0.103, hi - 0.103])
    face(hinge - 0.028, hinge + 0.028, edge - 0.024, edge + 0.024, 0.052, 0x766045)
}
