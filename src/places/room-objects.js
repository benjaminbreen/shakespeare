import { fitting } from '../things/fittings.js'
import { Vector3 } from 'three'
import { floorShadows, fourFeet } from '../things/shadows.js'
import { objectGeometry } from '../things/geometry.js'
import { objectsFor } from '../things/scene.js'
import { frame, toWorld, toLocal } from '../world/thames.js'

const { abs, hypot, max, min, round } = Math

// The floor light is baked once. Keep moving shadows out of that map
// and draw them together with the room that owns them.
function stools(group) {
  const seats = []
  function install(geo) {
    const shadows = floorShadows(group, 'Shadows under stools', seats.map(s => s.feet))
    seats.forEach(({ mount }, i) => mount(geo, shadows[i]))
  }
  return { seats, install }
}

// The room plan supplies the strip of floor clear of doors and work
// areas. The seat stays fixed if it cannot safely turn in that space.
export function looseStool(b, o, u, v, w, d, h, angle, seat, { back, front }) {
  if (!o.objectsRoot || max(w, d) > 0.56) return false
  const side = o.width / 2 - 0.31
  // The corners must clear the counter and shelves even as the seat
  // turns. Keep the full swing of the door free of loose furniture.
  const r = hypot(w, d) / 2
  if (abs(u) + r > side || v - r < back || v + r > front) return false
  if (o.fittings?.some(([x, z, W, D]) =>
    hypot(max(0, abs(u - x) - W / 2), max(0, abs(v - z) - D / 2)) < r + 0.01)) return false

  // The stool shares the room's wood, including its grain and shadows.
  // Record its vertices before the builder merges the material batches.
  const at = (x, z) => new Vector3(x, 0, z).applyMatrix4(b.frame)
  const world = (p) => o.onBankside ? toWorld(p.x, p.z) : [p.x, p.z]
  const base = at(u, v)
  const [x, z] = world(base)
  const y = base.y + (o.onBankside ? frame.y : 0)
  const [x0, z0] = world(at(-side, back)), [x1, z1] = world(at(side, front))
  const bounds = { minX: min(x0, x1), maxX: max(x0, x1), minZ: min(z0, z1), maxZ: max(z0, z1) }
  const address = o.id ?? [o.district, o.room, o.seed].join('.')
  const id = [address, 'stool', round(u * 1000), round(v * 1000)].join('.')
  const start = (b.bins.get('wood')?.pos.length || 0) / 3
  const facing = angle + Math.atan2(b.frame.elements[8], b.frame.elements[10])
  b.local(u, 0, v, angle, seat)
  const end = b.bins.get('wood').pos.length / 3
  const rest = fitting(b,'seat',u,h,v,{w,d,yaw:angle})
  const mount = (geo, shade) => {
    const move = objectGeometry([{ geo, start, end }], base.x, base.z, base.y)
    function draw(X, Z, lx = 0, lz = 0, yaw = 0) {
      rest.x = X
      rest.z = Z
      rest.moved = true
      rest.turn = yaw
      if (o.onBankside) {
        ;[X, Z] = toLocal(X, Z)
        ;[lx, lz] = [lz, -lx]
      }
      move(X, Z, lx, lz, yaw)
      shade(X, base.y + 0.019, Z, facing + yaw)
    }
    shade(base.x, base.y + 0.019, base.z, facing)
    const remove = objectsFor(o.objectsRoot).add({ id, kind: 'stool', x, y, z, r, h, bounds, draw })
    geo.addEventListener('dispose', remove)
  }
  b.looseWood ??= stools(b.g)
  const feet = fourFeet(r * 3.75, r * 3.75, w / 2 - 0.133, d / 2 - 0.101, 0.216)
  b.looseWood.seats.push({ mount, feet })
  return true
}
