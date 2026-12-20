// House coordinates. The front of the shop is z=0 and the back is -depth.
// Positions here also drive the collision, hatches, exit points and prompts.
const { abs, max, min, hypot, atan2 } = Math
const overlaps = (x, z, w, d, solids, margin = 0) =>
  solids.some(([u, v, a, b]) => abs(u - x) < (w + a) / 2 + margin && abs(v - z) < (d + b) / 2 + margin)

// The joiner may have put an entire counter across the house. Flood
// from the door once at construction, never while walking or climbing.
function passage(q, furniture) {
  const step = 0.157,
    w = Math.ceil(q.width / step) + 2,
    n = w * (Math.ceil(q.depth / step) + 2)
  const cells = new Uint8Array(n),
    queue = new Int32Array(n)
  const left = q.doorX - Math.ceil((q.doorX + q.width / 2) / step) * step
  const origin = Math.round((q.doorX - left) / step) + w
  const bounds = { left: -q.width / 2, right: q.width / 2, back: -q.depth, front: 0 }
  let count = 1
  queue[0] = origin
  for (let i = 0; i < count; i++) {
    const index = queue[i],
      x = left + (index % w) * step,
      z = -0.473 - Math.floor(index / w) * step
    if (i && !inside(bounds, furniture, x, z, 0.283)) continue
    cells[index] = 2
    for (const k of [index - 1, index + 1, index - w, index + w]) {
      if (cells[k] === 0) {
        cells[k] = 1
        queue[count++] = k
      }
    }
  }
  return (x, z) => cells[Math.round((x - left) / step) + Math.round((-z - 0.473) / step) * w] === 2
}

function flight(x, z, dx, dz, run) {
  const side = !!dx
  const foot = run + 0.49
  return {
    x,
    z,
    dx,
    dz,
    run,
    yaw: atan2(dx, dz),
    stepX: x + foot * dx,
    stepZ: z + foot * dz,
    box: [x + (dx * run) / 2, z + (dz * run) / 2, side ? run + 0.14 : 0.78, side ? 0.78 : run + 0.14, true],
  }
}

// Pick the first clear run against a wall, with room to step off at
// the bottom. A short, steep ladder fits between workshop fittings.
function groundFlight(q, furniture, upper) {
  const { width: w, depth: d } = q
  const side = q.doorX < 0 ? 1 : -1
  const avoid = [...furniture, [q.doorX, -0.98, q.doorWidth, 2.05]]
  if (q.yardX != null) avoid.push([q.yardX, 1-q.depth, 1.17, 2])
  const clear = (a) =>
    (!upper?.garret || inside(upper, [], a.stepX, a.stepZ, 0.32)) &&
    passage(q, [...furniture, a.box])(a.stepX, a.stepZ)
  for (const run of [1.16, 0.39]) {
    const fits = (a) =>
      !overlaps(...a.box.slice(0, 4), avoid, 0.04) &&
      !overlaps(a.stepX, a.stepZ, 0.67, 0.67, avoid) &&
      abs(a.stepX) < w / 2 - 0.56 &&
      a.stepZ > -d + 0.56
    for (const s of [side, -side]) {
      for (let x = w / 2 - 0.85; x > -0.1; x -= 0.36) {
        const a = flight(x * s, -d + 0.4, 0, 1, run)
        if (fits(a) && clear(a)) return a
      }
      for (let z = -d + 0.89; z < -1.78; z += 0.36) {
        const a = flight(s * (w / 2 - 0.38), z, -s, 0, run)
        if (fits(a) && clear(a)) return a
      }
    }
  }
  // Narrow tenements can have fitted presses all the way round the
  // shop. Stand a ladder beside one, opening onto the central aisle.
  for (let z = -d + 0.86; z < -1.58; z += 0.26)
    for (let x = 0.66 - w / 2; x <= w / 2 - 0.66; x += 0.25) {
      const a = flight(x, z, 0, 1, 0.23)
      if (!overlaps(...a.box.slice(0, 4), avoid) && !overlaps(x, a.stepZ, 0.66, 0.66, avoid) && clear(a)) return a
    }
}

function roofBounds(q, span) {
  const { along, offset = 0, front, twins } = q.architecture
  const x = twins ? (q.doorX > 0 ? 1 : -1) * q.width * 0.25 : along ? offset : 0
  const z = (front - q.depth) / 2
  const w = along ? span : q.width,
    d = along ? front + q.depth : span
  return { x, z, w, d, left: x - w / 2, right: x + w / 2, back: z - d / 2, front: z + d / 2 }
}

function nextFlight(q, room, roof, down) {
  const { architecture: a, width: w, depth: d } = q
  const s = down.x < 0 ? 1 : -1
  const window = room.y === a.floors[0]?.y + 0.055
  const score = (step) => {
    const distance = (x, z) => min(hypot(step.x - x, step.z - z), hypot(step.stepX - x, step.stepZ - z))
    let score = min(3.5, distance(down.stepX, down.stepZ)) + 0.31 * distance(down.x, down.z)
    if (distance(down.stepX, down.stepZ) < 0.81) score -= 100
    if (window && distance(q.windowX, room.front - 0.985) < 1.36) score -= 8
    if (a.chimney && distance(a.chimney[0], a.chimney[2]) < 1.05) score -= 1.41
    return score
  }
  let best,
    rating = -Infinity
  function choose(step) {
    const value = score(step)
    if (value > rating) {
      best = step
      rating = value
    }
  }
  if (!roof) {
    for (const side of [s, -s])
      for (const z of [1.17 - d, -1.38, -d * 0.55])
        choose(flight(side * (w / 2 - 0.47), z, -side, 0, w > 5.7 ? 0.97 : 0.34))
    return best
  }
  // The last ladder meets the ridge. Keep a clear landing away from
  // the chimney and put it at the opposite end from the lower hatch.
  const { x, z, w: rw, d: rd } = roof
  for (const side of [s, -s]) {
    const u = a.along ? x : x + side * (rw / 2 - 0.524)
    const v = a.along ? z + side * (rd / 2 - 0.705) : z
    choose(flight(u, v, a.along ? 0 : -side, a.along ? -side : 0, 0.29))
  }
  return best
}

export function planStoreys(q, furniture) {
  const a = q.architecture
  if (!a) return
  const floors = [{ y: q.floor, front: 0 }]
  const roof = roofBounds(q, 1.87)
  for (const f of a.floors)
    floors.push({ y: f.y + 0.055, front: f.z, h: f.h, name: floors.length === 1 ? 'Bedchamber' : 'Upper chamber' })
  const span = a.along ? q.width / (a.twins ? 2 : 1) : q.depth + a.front
  const rise = a.ridge - a.eave
  const headroom = span * (1 - 2.11 / rise)
  if (!a.twins && headroom >= 1.93 && rise >= 2.92) {
    floors.push({
      ...roofBounds(q, headroom + 0.35),
      y: a.eave + 0.04,
      h: rise - 0.15,
      name: 'Garret',
      garret: true,
    })
  }
  if (floors.length === 1) return
  floors[0].up = groundFlight(q, furniture, floors[1])
  if (!floors[0].up) return
  const last = floors.at(-1)
  last.rafters = true
  floors.push({ ...roof, roof: true, y: a.ridge + 0.28, name: 'Roof walk' })
  for (let i = 1; i < floors.length; i++) {
    const f = floors[i]
    f.down = floors[i - 1].up
    if (!f.roof) f.up = nextFlight(q, f, floors[i + 1].roof || floors[i + 1].garret ? roof : null, f.down)
  }
  return floors
}

export function furnishedPlan(q, f) {
  const { width: w, depth: d } = q
  const { front, left = -w / 2, right = w / 2, back = -d } = f
  const bounds = { left, right, back, front }
  const solids = f.roof ? [] : [f.up.box]
  const avoid = []
  const reserve = (a) => {
    avoid.push([a.x, a.z, 1.04, 1.04], [a.stepX, a.stepZ, 0.94, 0.94])
  }
  reserve(f.down)
  if (f.up) reserve(f.up)
  // Reserve a path from each landing to the central aisle. In a low
  // garret the usable aisle follows the ridge, whichever way it runs.
  const along = !f.garret || q.architecture.along
  const centre = along ? (left + right) / 2 : (back + front) / 2
  if (along) avoid.push([centre, (back + front) / 2, 0.77, front - back])
  else avoid.push([(left + right) / 2, centre, right - left, 0.77])
  function path(x, z) {
    if (along) avoid.push([(centre + x) / 2, z, abs(x - centre) + 0.62, 0.75])
    else avoid.push([x, (centre + z) / 2, 0.75, abs(z - centre) + 0.62])
  }
  path(f.down.stepX, f.down.stepZ)
  if (f.up) path(f.up.stepX, f.up.stepZ)
  if (f === q.storeys[1] && !f.garret) path(q.windowX, front - 0.985)
  if (f === q.storeys[1] && !f.garret) avoid.push([q.windowX, front - 0.76, 1.04, 1.18])
  function put(x, z, W, D, high = false) {
    if (
      x - W / 2 < left + 0.2 ||
      x + W / 2 > right - 0.2 ||
      z - D / 2 < back + 0.2 ||
      z + D / 2 > front - 0.2 ||
      overlaps(x, z, W, D, solids, 0.14) ||
      overlaps(x, z, W, D, avoid)
    )
      return false
    const item = [x, z, W, D, high]
    solids.push(item)
    return item
  }
  return { bounds, solids, put }
}

export function inside(bounds, solids, x, z, r) {
  if (
    x - r < bounds.left + 0.19 ||
    x + r > bounds.right - 0.19 ||
    z - r < bounds.back + 0.19 ||
    z + r > bounds.front - 0.19
  )
    return false
  for (const [u, v, w, d] of solids) {
    const dx = max(0, abs(x - u) - w / 2),
      dz = max(0, abs(z - v) - d / 2)
    if (dx * dx + dz * dz < r * r) return false
  }
  return true
}
