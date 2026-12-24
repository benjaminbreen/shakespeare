// A metre of wall should hold its shadow when Will turns away from the
// corner. Bake a low resolution field once, in metres. Four channels carry
// contact shade, window light, lamplight and the extent of the rooms.
// Each storey has its own light. The shader samples it on people too.
import { Data3DTexture, LinearFilter, Vector3 } from 'three'
const { ceil, floor, min, max } = Math

// The centres of the windows or openings and the reach of the sky
// reflected into each room. These are artistic estimates.
const windsor = [
  ...[-31.85, -22.92, -13.67].map((x) => [x, 6.29, -5.3, 3.9, 3.6, 6.7]),
  ...[-6.56, -2.55, 1.83, 5.64].map((x) => [x, 6.21, -6.1, 3.42, 4.5, 7.5]),
  ...[11.2, 20.8].map((x) => [x, 3.8, 0.9, 5.5, 5.9, 7]),
  [-15, 5.93, 5.68, 3.4, 2.9, 4.89],
  [-5.8, 5.97, 6.52, 3.62, 3.37, 5.7],
  [-1.3, 5.97, 6.52, 3.62, 3.37, 5.7],
  [24.16, 1.56, 14, 5.67, 2.74, 4.18],
  [24.16, 1.7, 17.57, 4.32, 2.61, 2.96],
  [24.16, 1.7, 10.2, 4.75, 2.63, 3.35],
  [8, 1.61, 13, 5, 2.84, 2.41],
]
const crosby = [
  [-46.13, 2.82, 18.04, 6.35, 5.25, 3.6],
  [-45, 1.6, 30, 4.92, 2.69, 2.18],
  [-56, 1.68, 30, 3.6, 2.74, 3.25],
  [-51.27, 1.58, 30, 3.16, 2.86, 3.25],
  [-43.56, 1.6, 5, 1.8, 2.62, 4.73],
  [-46.3, 1.5, 14.6, 2.82, 2.27, 3.98],
  [-47.4, 5.7, 14.4, 4.34, 3.35, 5.55],
  [-31.65, 1.49, 32.3, 4.4, 3.25, 5],
]
for (let i = 0; i < 8; i++) {
  crosby.push([-36.6, 5.61, 13 + i * 2.02, 6.7, 7.2, 2.45])
  if (i >= 4) crosby.push([-44.5, 5.75, 13 + i * 2.02, 6.3, 7.7, 2.39])
}

export function* houseLight(house, fixtures, castle) {
  const pitch = 0.25
  const origin = castle ? new Vector3(-39, -1, -9) : new Vector3(-58, -1, 3)
  const size = castle ? new Vector3(72, 12, 32) : new Vector3(34, 13, 35)
  return yield* bake(house, fixtures, castle ? windsor : crosby, origin, size, pitch)
}

// In a street room, use the actual footprint of each piece of furniture.
// The room, like the camera, can be in either of the two Thames frames.
export function streetLight(q, solids) {
  const pitch = 0.22
  // A house at an angle stores its light in its own axes. The shader turns
  // each point the same way (`lens` in src/finish.js).
  const [ox, oz, c, s] = q.lens || [0, 0, 1, 0]
  const turned = ([x, y, z]) => [(x - ox) * c - (z - oz) * s, y, (z - oz) * c + (x - ox) * s]
  const at = (p) => turned(q.viewAt(p))
  function bounds(i, k, w, d, h, kind) {
    const [x, y, z] = at([i - w / 2, 0, k - d / 2])
    const [X, Y, Z] = at([i + w / 2, h, k + d / 2])
    return { x: min(x,X), y, z: min(z,Z), X: max(x,X), Y, Z: max(z,Z), kind }
  }
  const room = bounds(0, -q.depth / 2, q.width - 0.32, q.depth - 0.32, 2.82)
  room.floor = room.y
  room.ceiling = room.Y
  const origin = new Vector3(room.x - 0.52, room.y - 0.34, room.z - 0.52)
  const size = new Vector3(room.X - room.x + 1.04, 3.5, room.Z - room.z + 1.04)
    .divideScalar(pitch).ceil().multiplyScalar(pitch)
  const walls = solids.map(([i, k, w, d, tall]) =>
    bounds(i, k, w, d, tall ? 1.86 : max(w, d) < 0.66 ? 0.47 : 0.79, 'furniture'))
  // Shading at the foot of the wainscot and at the joints of the plaster.
  for (const side of [-1, 1])
    walls.push(bounds(side * (q.width / 2 - 0.12), -q.depth / 2, 0.1, q.depth, 2.82))
  walls.push(bounds(0, -q.depth + 0.14, q.width, 0.12, 2.82))
  const fixtures = q.lamps.map(({pos, power}) => [turned(pos.toArray()), power * 0.64])
  // Light reaches further into the room than along the wall. Rotate
  // the footprint too, including the side casement in Will's chamber.
  const across = Math.abs(at([1, 0, 0])[0] - at([0, 0, 0])[0]) < .5
  const windows = (q.windows || [[q.windowX, 1.54, -0.68]]).map(([x, y, z, side = false]) => {
    const alongX = across !== side
    return [...at([x, y, z]), alongX ? 4.25 : 3.33, 3.07, alongX ? 3.33 : 4.25]
  })
  // Street rooms are small and must be lit in the same frame.
  const job = bake({ rooms: [room], walls }, fixtures, windows, origin, size, pitch)
  let step = job.next()
  while (!step.done) step = job.next()
  const field = step.value
  field.lens = q.lens
  field.open = q.swing ?? 0
  field.door = new Vector3(...q.viewAt([q.doorX, 1.09, -0.41]))
  return field
}

function* bake(house, fixtures, windows, origin, size, pitch) {
  const nx = Math.round(size.x / pitch),
    ny = Math.round(size.y / pitch),
    nz = Math.round(size.z / pitch)
  const data = new Uint8Array(nx * ny * nz * 4)
  // A whole hall can span hundreds of thousands of cells. Pause between
  // slices, keeping the original order of overlapping lights and shadows.
  let cells = 0
  function* fill(x, y, z, X, Y, Z, fn) {
    const left = max(0, floor((x - origin.x) / pitch)),
      right = min(nx, ceil((X - origin.x) / pitch))
    const front = max(0, floor((z - origin.z) / pitch)),
      back = min(nz, ceil((Z - origin.z) / pitch))
    const low = max(0, floor((y - origin.y) / pitch)),
      high = min(ny, ceil((Y - origin.y) / pitch))
    if (right <= left || high <= low) return
    for (let k = front; k < back; k++) {
      cells += (right - left) * (high - low)
      if (cells > 65536) {
        cells = 0
        yield
      }
      for (let j = low; j < high; j++) {
        let u = origin.x + (left + 0.5) * pitch
        const v = origin.y + (j + 0.5) * pitch,
          w = origin.z + (k + 0.5) * pitch
        let offset = ((k * ny + j) * nx + left) * 4
        for (let i = left; i < right; i++, u += pitch, offset += 4) fn(offset, u, v, w)
      }
    }
  }
  for (const q of house.rooms) {
    const { x, z, X, Z, floor: y, ceiling: Y } = q
    if (q.outside) {
      // A roofless court has a broad skylight. Leave the centre in full
      // daylight and let only its edges pick up wall shade and lamp pools.
      // Fade across the parapet and openings into the adjacent rooms.
      yield* fill(x, y - 0.3, z, X, y + 6, Z, (i, u, v, w) => {
        const edge = min(u - x, X - u, w - z, Z - w)
        const near = min(1, max(0, (4.25 - edge) * 0.43))
        const height = min(1, max(0, (y + 6 - v) * 0.4))
        const mix = near * height * min(1, edge * 3.8)
        data[i + 1] = max(data[i + 1], 139 * min(1, mix * 2))
        data[i + 3] = max(data[i + 3], 211 * mix)
      })
      continue
    }
    yield* fill(x - 0.6, y - 0.32, z - 0.6, X + 0.6, Y + 0.32, Z + 0.6, (i, u, v, w) => {
      const distance = min(u - x, X - u, w - z, Z - w, (v - y) * 2, (Y - v) * 2)
      const amount = max(0, min(1, 0.8 + distance * 1.36))
      data[i + 3] = max(data[i + 3], 255 * amount)
      const high = min(1, max(0, 1 - (Y - v) / 1.19))
      data[i] = max(data[i], high * high * 81 * amount)
    })
  }
  for (const q of house.walls) {
    if (q.off || q.kind === 'cloth' || q.kind === 'door') continue
    const { x, y, z, X, Y, Z } = q
    const furnishing = q.kind === 'furniture'
    const r = furnishing ? 0.69 : 1.13
    yield* fill(x - r, y - r, z - r, X + r, Y + r, Z + r, (i, u, v, w) => {
      if (!data[i + 3]) return
      const dx = max(x - u, u - X, 0),
        dy = max(y - v, v - Y, 0),
        dz = max(z - w, w - Z, 0)
      const f = max(0, 1 - (dx * dx + dy * dy + dz * dz) / (r * r))
      // Taper below benches, leaving light on the polished tops.
      // Broad indirect shade deepens at the foot of a wall and fades
      // up the plaster. The depth pass supplies only the fine joint.
      const foot = max(0, 1 - Math.abs(v - y) / 0.76)
      const shade = furnishing ? 0.84 * min(1, max(0, (Y - v) / 0.48)) : 0.31 + 0.38 * foot * foot
      data[i] = 255 - (255 - data[i]) * (1 - shade * f * f * f)
    })
  }
  function* pool(channel, x, y, z, w, h, d, power) {
    yield* fill(x - w, y - h, z - d, x + w, y + h, z + d, (i, u, v, k) => {
      if (!data[i + 3]) return
      const f = max(0, 1 - ((u - x) / w) ** 2 - ((v - y) / h) ** 2 - ((k - z) / d) ** 2)
      data[i + channel] = 255 - (255 - data[i + channel]) * (1 - power * f * f)
    })
  }
  for (const source of windows) yield* pool(1, ...source, 0.93)
  for (const [[x, y, z], power] of fixtures) {
    const reach = min(5.35, 1.89 + power * 0.86)
    yield* pool(2, x, y, z, reach, reach * 0.93, reach, min(1, 0.26 + power * 0.21))
    // A bright core on nearby faces and a softer, wider pool below.
    const r = min(1.7, reach * 0.47)
    yield* pool(2, x, y - 0.24, z, r, 1.4 * r, r, min(0.74, power * 0.49))
  }
  const map = new Data3DTexture(data, nx, ny, nz)
  map.minFilter = map.magFilter = LinearFilter
  map.needsUpdate = true
  return { map, windows, origin, scale: new Vector3(1 / size.x, 1 / size.y, 1 / size.z) }
}
