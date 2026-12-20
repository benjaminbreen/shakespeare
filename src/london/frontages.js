// Closed houses lining the long streets. Both distances use the same
// plot, the same timber design and the same windows at night. A cell owns
// its geometry only. Materials and their maps are shared across London.
import { BufferAttribute, BufferGeometry, Color, Group, Mesh } from 'three'
import { design } from '../places/building.js'
import { scale, stocks } from '../places/craft.js'
import { paneUV } from '../places/glazing.js'
import { skylineMaterial } from '../west/skyline.js'
import { rng } from '../world/random.js'

const { cos, sin, PI, min, max, round, sqrt } = Math
const sides = [-1, 1]
const iron = 0x383030, recess = 0x302621, glass = 0xd9decb
const paint = new Color()
// Same averages as the distant shop fronts on Cheapside.
const pigment = {
  brick: new Color(0xb36a4a), tiles: new Color(0xa45136), stone: new Color(0xa99e8c),
  wood: new Color(0xcac1b8), plaster: new Color(0xeee7d6),
}
let distant

// Write directly to a packed vertex buffer per material, with no temporary
// objects in the scene graph. Keep scratch space for one cell and transfer
// only the portion each mesh needs. The large streets can exceed 64k verts.
class Batch {
  constructor() {
    this.start()
    this.reserve(256)
  }
  start() {
    this.count = 0
    this.indices = 0
  }
  reserve(n) {
    function grow(old, Type, size) {
      const a = new Type(n * size)
      if (old) a.set(old)
      return a
    }
    this.capacity = n
    this.pos = grow(this.pos, Float32Array, 3)
    this.norm = grow(this.norm, Int8Array, 3)
    this.color = grow(this.color, Uint8ClampedArray, 3)
    this.uv = grow(this.uv, Float32Array, 2)
    this.index = grow(this.index, Uint32Array, 1.5)
  }
  mesh(mat, near) {
    const n = this.count
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(this.pos.slice(0, n * 3), 3))
    g.setAttribute('normal', new BufferAttribute(this.norm.slice(0, n * 3), 3, true))
    g.setAttribute('color', new BufferAttribute(new Uint8Array(this.color.buffer.slice(0, n * 3)), 3, true))
    g.setAttribute('uv', new BufferAttribute(this.uv.slice(0, n * 2), 2))
    const Index = n < 65536 ? Uint16Array : Uint32Array
    g.setIndex(new BufferAttribute(new Index(this.index.subarray(0, this.indices)), 1))
    const mesh = new Mesh(g, mat)
    mesh.receiveShadow = true
    mesh.castShadow = near
    return mesh
  }
}

const batches = {}
class Street {
  constructor(near) {
    this.near = near
    for (const batch of Object.values(batches)) batch.start()
  }
  finish() {
    const group = new Group()
    group.name = this.near ? 'London · street' : 'London · rooftops'
    const mats = stocks()
    for (const [key, batch] of Object.entries(batches)) {
      if (!batch.count) continue
      const mat = this.near ? mats[key] : (distant ??= skylineMaterial())
      const mesh = batch.mesh(mat, this.near)
      mesh.name = 'Surface · ' + key
      group.add(mesh)
    }
    return group
  }
  // A lot is centred at the foot of the house. Working in each wall's own
  // frame lets a back lane have the same casements as the street.
  faceStreet(lot, turn = 0) {
    this.x = lot.x
    this.y = lot.y
    this.z = lot.z
    this.c = cos(lot.angle + turn)
    this.s = sin(lot.angle + turn)
  }
  face(a, b, c, d, colour, skin = 'wood', low = 1, high = 1, uv) {
    const key = this.near ? skin : 'skyline'
    const bin = batches[key] ??= new Batch()
    const start = bin.count
    if (start + 4 > bin.capacity) bin.reserve(bin.capacity * 2)
    paint.set(colour)
    if (!this.near && pigment[skin]) paint.multiply(pigment[skin])
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]
    const ex = c[0] - b[0], ey = c[1] - b[1], ez = c[2] - b[2]
    const x = dy * ez - dz * ey, y = dz * ex - dx * ez, z = dx * ey - dy * ex
    const k = 127 / sqrt(x*x + y*y + z*z)
    const nx = round(k * (x * this.c + z * this.s)), ny = round(k * y)
    const nz = round(k * (z * this.c - x * this.s))
    const plain = !this.near && !uv
    const u = uv ? uv[0] : plain ? -1 : sqrt(dx*dx + dy*dy + dz*dz) / scale[skin][0]
    const v = uv ? uv[1] : plain ? 0 : sqrt(ex*ex + ey*ey + ez*ez) / scale[skin][1]
    const v0 = uv ? uv[2] : 0
    for (let i = 0; i < (d ? 4 : 3); i++) {
      const p = i === 0 ? a : i === 1 ? b : i === 2 ? c : d
      const n = bin.count++, j = n * 3
      bin.pos[j] = this.x + this.c * p[0] + this.s * p[2]
      bin.pos[j+1] = this.y + p[1]
      bin.pos[j+2] = this.z + this.c * p[2] - this.s * p[0]
      bin.norm[j] = nx
      bin.norm[j+1] = ny
      bin.norm[j+2] = nz
      const shade = 255 * (i < 2 ? low : high)
      bin.color[j] = paint.r * shade
      bin.color[j+1] = paint.g * shade
      bin.color[j+2] = paint.b * shade
      bin.uv[n*2] = plain ? -1 : i === 1 || i === 2 ? (!d && i === 2 ? u/2 : u) : 0
      bin.uv[n*2+1] = i < 2 ? v0 : v0 + v
    }
    bin.index[bin.indices++] = start
    bin.index[bin.indices++] = start+1
    bin.index[bin.indices++] = start+2
    if (d) {
      bin.index[bin.indices++] = start
      bin.index[bin.indices++] = start+2
      bin.index[bin.indices++] = start+3
    }
  }
  panel(l, r, y, h, z, colour, skin = 'wood', low, high, uv) {
    if (r <= l || h <= y) return
    // Cut posts along the grain.
    if (skin === 'wood' && h - y > r - l)
      this.face([r,y,z], [r,h,z], [l,h,z], [l,y,z], colour, skin, low, high)
    else this.face([l,y,z], [r,y,z], [r,h,z], [l,h,z], colour, skin, low, high, uv)
  }
  beam(x, y, u, v, z, w, colour) {
    const k = w * .5 / sqrt((u-x)**2 + (v-y)**2)
    const a = (v-y) * k, b = (x-u) * k
    this.face([x+a,y+b,z], [u+a,v+b,z], [u-a,v-b,z], [x-a,y-b,z], colour, 'wood', .76)
  }
  ledge(l, r, y, z, front, colour, skin = 'wood') {
    this.face([l,y,front], [r,y,front], [r,y,z], [l,y,z], colour, skin)
  }
  // Returns for sills, projecting bays, chimney crowns and the shop board.
  project(l, r, y, h, z, front, colour, skin = 'wood') {
    this.panel(l, r, y, h, front, colour, skin)
    this.ledge(l, r, h, z, front, colour, skin)
    this.ledge(l, r, y, front, z, colour, skin)
    for (const x of [l, r]) this.face([x,y,z], [x,y,front], [x,h,front], [x,h,z], colour, skin, .78)
  }
}

function windowBank(b, m, centre, sill, z, w, h, lights, street, oriel = false) {
  const l = centre - w/2, r = centre + w/2, top = sill + h
  const depth = oriel ? .26 : .038
  const front = z + depth
  const pane = paneUV(m.glazing, w, h, lights)
  b.panel(l, r, sill, top, front + .012, glass, 'glass', 1, 1, pane)
  if (!b.near) return
  const { oak, frame } = m
  if (oriel) {
    b.project(l-.1, r+.1, sill-.07, top+.09, z, front, oak)
    for (const x of [l-.105, r+.105])
      b.face([x,sill,z], [x,sill,front], [x,top,front], [x,top,z], glass, 'glass', 1, 1, paneUV(m.glazing, depth, h, 1))
  } else b.panel(l-.08, r+.08, sill-.085, top+.08, front, oak)
  if (!street) {
    b.panel(centre-.036, centre+.036, sill, top, front+.03, frame)
    return
  }
  for (let n = 0; n <= lights; n++) {
    const x = l + n*w/lights
    const a = !n || n === lights ? .049 : .03
    b.panel(x-a, x+a, sill-.03, top+.018, front+.026, frame, 'wood', .63, 1)
  }
  const rail = sill + h*m.glazing.rail
  b.panel(l-.05, r+.05, rail-.036, rail+.036, front+.032, frame, 'wood', .66, 1)
  b.panel(l-.11, r+.11, top, top+.12, front+.052, oak, 'wood', .65, 1)
  b.project(l-.12, r+.12, sill-.096, sill, z, front+.085, frame)
  if (m.fine) {
    b.panel(l-.1, r+.1, top+.05, top+.078, front+.056, m.mould)
    b.panel(l-.1, r+.1, sill-.052, sill-.026, front+.089, m.mould)
  }
}

function door(b, m, centre, z, w, side) {
  const l = centre - w/2, r = centre + w/2, edge = z+.095
  b.panel(l, r, -.08, 2.24, z+.032, m.stain)
  if (!b.near) return
  b.panel(l-.08, r+.08, -.1, 2.6, z+.018, recess)
  b.panel(l, r, 2.28, 2.58, z+.03, glass, 'glass', 1, 1, paneUV(m.glazing, w, .3))
  for (let i = 1; i < 6; i++) {
    const x = l + w*i/6
    b.panel(x-.006, x+.006, .02, 2.235, z+.037, recess)
  }
  for (const x of [l-.07, r+.07])
    b.project(x-.061, x+.061, 0, 2.61, z, edge, m.oak)
  b.project(l-.18, r+.18, 2.19, 2.29, z, edge+.02, m.frame)
  b.project(l-.18, r+.18, 2.57, 2.72, z, edge+.044, m.frame)
  b.panel(l-.14, r+.14, 2.60, 2.63, edge+.048, m.mould)
  b.project(l-.14, r+.14, -.14, .056, z, z+.226, 0xe2d4b7, 'stone')
  for (const y of [.45, 1.81]) {
    const a = centre + side*w*.49, c = centre + side*w*.086
    b.panel(min(a,c), max(a,c), y-.039, y+.039, z+.041, iron)
    b.beam(c-.047, y-.047, c+.047, y+.047, z+.045, .132, iron)
  }
  const x = centre - side*w*.35
  b.panel(x-.053, x+.053, .95, 1.17, z+.046, iron)
  b.project(x-.022, x+.022, .99, 1.12, z+.05, z+.095, 0xe8b758)
}

// Shuttered trades share the same narrow frontage as the houses. The top
// shutter hinges out over the lane, the lower one forms a stall board.
const dyes = [0x307078, 0x963e31, 0xa27d3b, 0xebe0c6, 0x62304c, 0x2b4737, 0x8a5536]
function stall(b, m, l, r, z, roll) {
  const w = r-l
  b.panel(l, r, .72, 2.56, z+.026, recess)
  if (!b.near) return
  for (const x of [l, r]) {
    b.project(x-.072, x+.072, .26, 2.6, z, z+.147, m.oak)
    b.face([x,1.77,z+.118], [x,2.35,z+.821], [x,2.42,z+.82], [x,1.88,z+.117], m.frame)
  }
  b.project(l-.13, r+.13, .787, .88, z, z+.268, m.frame)
  b.panel(l, r, .085, .786, z+.065, m.stain)
  for (let x = l+.4; x < r-.07; x += .4)
    b.panel(x-.012, x+.012, .1, .78, z+.078, m.oak)
  b.project(l-.15, r+.15, 2.505, 2.67, z, z+.179, m.oak)
  const front = z+.93
  b.face([l-.1,2.34,front], [r+.1,2.34,front], [r+.1,2.69,z+.06], [l-.1,2.69,z+.06], m.stain)
  b.panel(l-.1, r+.1, 2.26, 2.344, front, m.frame)
  b.panel(l-.1, r+.1, 2.30, 2.325, front+.005, m.mould)

  // Display cloth or bound books. Keep all stock inside the board's edge.
  const cloth = roll() < .53
  const rows = max(1, round(w / (cloth ? .8 : 1.2)))
  for (let i = 0; i < rows; i++) {
    const p = l + (i + .5)*w/rows
    if (cloth) {
      const n = 1 + Math.floor(roll()*4)
      for (let j = 0; j < n; j++) {
        const a = min(.35, w/rows*.43) * (1 - j*.045), y = .88+j*.128
        b.project(p-a, p+a, y, y+.124, z+.034, z+.19+roll()*.034, dyes[Math.floor(roll()*dyes.length)])
      }
    } else {
      const n = 3 + Math.floor(roll()*4)
      for (let j = 0; j < n; j++) {
        const x = p + (j-n/2)*.09, h = 1.13+roll()*.14
        b.panel(x, x+.087, .88, h, z+.114, dyes[Math.floor(roll()*dyes.length)])
        b.panel(x, x+.087, h-.067, h-.044, z+.123, 0xd9a95a)
      }
    }
  }
}

function ground(b, m, z) {
  const roll = rng(m.seed ^ 23761)
  const side = roll() < .5 ? -1 : 1
  const doorWidth = max(1.08, min(1.34, m.w*.215))
  const x = side*(m.w/2 - doorWidth/2 - min(.34 + .22*roll(), m.w*.11))
  const l = side < 0 ? x + doorWidth/2 + .34 : -m.w/2 + .34
  const r = side < 0 ? m.w/2 - .34 : x - doorWidth/2 - .34
  door(b, m, x, z, doorWidth, side)
  if (roll() < .35 && r-l > 1.35) stall(b, m, l, r, z, roll)
  else {
    const n = r-l > 4.1 ? 2 : 1, bay = (r-l)/n
    const w = min(2.58, bay*.81)
    for (let i = 0; i < n; i++) {
      const u = l + (i+.5)*bay
      windowBank(b, m, u, .9, z, w, 1.44, max(2, round(w/.44)), true)
      if (!b.near) continue
      for (const t of sides) {
        const a = u + t*(w/2+.126), end = u+t*(bay/2+.069)
        if (Math.abs(end-a) < .22) continue
        b.panel(min(a,end), max(a,end), .85, 2.4, z+.073, m.stain)
        for (const y of [1.09, 2.1]) b.panel(min(a,end), max(a,end), y, y+.055, z+.085, iron)
      }
    }
  }
  if (!b.near) return
  for (const t of sides) {
    const p = (m.w/2-.1)*t
    b.project(p-.096, p+.096, .32, 3, z, z+.18, m.frame)
    // Knee braces support the first jetty.
    const u = z + .135 + m.per[1].z
    b.face([p,2.22,z+.146], [p,2.94,u], [p,3,u-.127], [p,2.45,z+.143], m.oak)
  }
  b.project(-m.w/2, m.w/2, 2.8, 3.05, z, z+.17, m.frame)
}

function front(b, m, f, z) {
  const l = -m.w/2, r = m.w/2, y = f.y, h = y+f.h
  b.panel(l, r, y, h, z, m.wash, 'plaster', .93, .72)
  b.panel(l, r, y, y+.2, z+.052, m.frame)
  if (b.near) {
    b.panel(l, r, h-.14, h, z+.021, m.frame)
    if (m.fine) b.panel(l, r, y+.138, y+.172, z+.062, m.mould)
    if (m.studs === 'close') {
      for (let x = l+.32; x < r-.16; x += .32)
        b.panel(x-.043, x+.043, y+.2, h-.14, z+.016, m.frame)
    } else if (m.studs !== 'render') {
      b.panel(l, r, y+.644, y+.747, z+.021, m.frame)
      for (let i = 0; i < f.openings; i++) {
        const x = l + (i+.5)*f.bay
        for (const t of sides) {
          if (m.studs === 'braced')
            b.beam(x+t*(f.bay*.5-.09), y+.18, x+t*.06, y+.69, z+.023, .12, m.oak)
          else {
            const u = x+t*f.wLight*.35
            b.panel(u-.056, u+.056, y+.2, h-.14, z+.016, m.oak)
          }
        }
      }
    }
  }
  for (let i = 0; i <= f.openings; i++) {
    const x = l+i*f.bay
    b.panel(max(l, x-.092), min(r, x+.092), y+.18, h, z+.03, m.frame)
    if (i === f.openings) break
    windowBank(b, m, x+f.bay/2, y+.745, z, f.wLight, f.h-.998, f.panes, true, i === f.oriel)
  }
}

function house(b, lot) {
  const m = design({ ...lot, levels: max(2, lot.levels), district: 'city' })
  const x = m.w/2, z = m.d/2
  const plinth = .4
  // Limit projections into narrow lanes even when every floor is jettied.
  const scale = min(1, .55/m.jetty)
  m.jetty *= scale
  for (const f of m.per) f.z *= scale

  for (let t = 0; t < 4; t++) {
    b.faceStreet(lot, t*PI/2)
    const flank = t === 1 || t === 3
    const edge = flank ? x : t === 0 ? z-.135 : z
    const a = flank ? -z : -x, c = -a
    b.panel(a, c, -1.15, plinth, edge+.01, 0xe6d3b8, 'stone', .5, .94)
    if (t === 0) {
      b.panel(-x, x, plinth, 3.05, edge, m.wash, 'plaster', .88, .61)
      ground(b, m, edge)
      for (let i = 1; i < m.n; i++) {
        const f = m.per[i], end = z+f.z
        const start = i === 1 ? edge : z+m.per[i-1].z
        if (end > start) b.ledge(-x, x, f.y, end, start, m.oak)
        front(b, m, f, end)
      }
      continue
    }
    if (!b.near) {
      b.panel(a, c, plinth, m.eave, edge, m.wash, 'plaster', .73, .9)
      for (let i = 1; i < m.n; i++) {
        const f = m.per[i]
        const u = flank ? (t === 1 ? a-f.z : c) : a
        const v = flank ? (t === 3 ? c+f.z : a) : c
        if (flank) b.panel(min(u,v), max(u,v), f.y, f.y+f.h, edge, m.wash, 'plaster')
        windowBank(b, m, 0, f.y+.75, edge, 1.36, 1.23, 3, false)
      }
      continue
    }
    for (const f of m.per) {
      const y = f.y || plinth, h = f.y+f.h
      const over = f.y ? f.z : -.135
      const l = t === 1 ? a-over : a, r = t === 3 ? c+over : c
      b.panel(l, r, y, h, edge, m.wash, 'plaster', .93, .77)
      b.panel(l, r, y, y+.16, edge+.027, m.frame)
      b.panel(l, l+.119, y+.16, h, edge+.018, m.frame)
      b.panel(r-.119, r, y+.16, h, edge+.018, m.frame)
      for (const sign of sides) {
        const p = (l+r)/2 + sign*(r-l)*.244
        b.panel(p-.054, p+.054, y+.16, h, edge+.021, m.frame)
        if (m.studs === 'braced')
          b.beam(sign === 1 ? r-.12 : l+.12, y+.27, p, h-.08, edge+.012, .123, m.oak)
      }
      if (f.y || !flank) windowBank(b, m, 0, f.y+.75, edge, 1.36, 1.23, 3, false)
      else b.panel(l, r, 1.51, 1.65, edge+.031, m.oak)
    }
  }
  b.faceStreet(lot, m.frontGable ? 0 : PI/2)
  if (m.twins) {
    for (const side of sides) roof(b, m, side*x*.5, x*.5, -z, z+m.jetty)
  } else if (m.frontGable) roof(b, m, 0, x, -z, z+m.jetty)
  else roof(b, m, -m.jetty*.5, z+m.jetty*.5, -x, x)
  b.faceStreet(lot)
  const [u, top, v] = m.chimney
  const p = v+z, w = m.stack === 'pair' ? .49 : .34
  b.project(u-w, u+w, m.eave, top-.12, p-.28, p+.28, 0xffe0c4, 'brick')
  b.panel(u-w, u+w, m.eave, top-.12, p-.28, 0xffe0c4, 'brick')
  if (b.near) {
    b.project(u-w-.054, u+w+.054, top-.12, top, p-.34, p+.34, 0xf3cbad, 'brick')
    b.panel(u-w-.054, u+w+.054, top-.12, top, p-.34, 0xf3cbad, 'brick')
    b.ledge(u-w+.07, u+w-.07, top+.011, p-.192, p+.192, recess)
  }
}

function roof(b, m, u, half, back, street) {
  const { eave: y, ridge: h, roofTint, frame, wash } = m
  for (const s of sides) {
    const x = u+s*half
    const z = s === 1 ? street : back
    b.face([u-half,y,z], [u+half,y,z], [u,h,z], null, wash, 'plaster', .98, .74)
    b.face([x,y,back-.108], [x,y,street+.108], [u,h,street+.108], [u,h,back-.108], roofTint, 'tiles', .79)
    if (!b.near) continue
    const p = z + s*.056
    b.panel(u-half, u+half, y-.124, y+.093, p, frame)
    for (const t of sides) {
      b.beam(u+t*half, y, u, h, z+s*.104, .156, frame)
      if (m.fine) b.beam(u+t*half, y, u, h, z+s*.113, .046, m.mould)
      b.panel(u+half*t*.42-.043, u+half*t*.42+.043, y+.09, y+(h-y)*.57, p, frame)
    }
    b.panel(u-.056, u+.056, y+.09, h-.055, p, frame)
    if (s === 1) {
      const w = min(1.37, half*.59)
      windowBank(b, m, u, y+.34, p+.014, w, min(1.16, (h-y)*.45), round(w/.45), false)
    }
  }
}

// Both exports consume { x, y, z, angle, width, depth, levels, seed }.
// Angle is a Y rotation, with the street on local +Z.
function render(lots, near) {
  const street = new Street(near)
  for (const lot of lots) house(street, lot)
  return street.finish()
}
export function frontages(lots) {
  return render(lots, true)
}
export function roofs(lots) {
  return render(lots, false)
}
