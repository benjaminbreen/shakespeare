import { quarter, corners } from '../london/plots.js'
import { project, trace, direction } from '../world/geography.js'
import { shelves } from '../world/strand.js'
import { createAtlas } from './atlas.js'
// The compass glass uses the same north-up survey and property register
// as the paper map. Only the glass turns with the camera.
import { G, $, sin, cos, PI, hypot, min, max, clamp, atan2, vec } from './session.js'
import { bridgeZ, bridgeHalf, landings, bay, spans, landingHalf } from '../bridge/plan.js'
import { frame as south, width as river } from '../world/thames.js'
import { wharfEdge, axis } from '../south/plan.js'
import { sheetFor, surfaces, edition, arenas } from '../world/survey.js'
import { bearing, toAtlas } from '../world/atlas.js'
import { roads } from '../world/routes.js'
import { greyhound } from '../world/parcels.js'
import { stops } from '../world/sites.js'
import { chart as countryside, limits, spread } from '../country/chart.js'
import { city, beyond } from '../country/lie.js'

const TAU = PI * 2
// A remainder that is never negative.
const mod = (a, n) => ((a % n) + n) % n
const gold = (a) => 'rgba(236,208,154,' + a + ')'
const cream = (a) => 'rgba(255,241,205,' + a + ')'
const red = '#d2593b'
const dark = 'rgba(20,15,14,'
// Metres from Will to the rim of the glass: in a street, and in the fields.
const reach = 54, wide = 210

let plan = null

// The ridge of a roof along the longer side of a box, and for a great
// building the four hips that run down to its corners.
function roof(ridge, hips, b, inset) {
  const w = b.X - b.x,
    d = b.Z - b.z,
    x = (b.x + b.X) / 2,
    z = (b.z + b.Z) / 2
  const i = min(w, d) * inset
  const ends =
    w >= d
      ? [
          [b.x + i, z],
          [b.X - i, z],
        ]
      : [
          [x, b.z + i],
          [x, b.Z - i],
        ]
  ridge.moveTo(...ends[0])
  ridge.lineTo(...ends[1])
  if (!hips) return
  const corners =
    w >= d
      ? [
          [b.x, b.z, b.x, b.Z],
          [b.X, b.z, b.X, b.Z],
        ]
      : [
          [b.x, b.z, b.X, b.z],
          [b.x, b.Z, b.X, b.Z],
        ]
  ends.forEach(([ex, ez], n) => {
    const c = corners[n]
    hips.moveTo(c[0], c[1])
    hips.lineTo(ex, ez)
    hips.lineTo(c[2], c[3])
  })
}

// Cache the projected paths. Only long edges need intermediate vertices.
class PlatePath extends Path2D {
  moveTo(x,z) { super.moveTo(...project(x,z)) }
  lineTo(x,z) { super.lineTo(...project(x,z)) }
  chain(points, closed=false) {
    const line=trace(points)
    this.moveTo(...line[0])
    for(let i=1;i<line.length;i++)this.lineTo(...line[i])
    if(closed)this.closePath()
  }
  rect(x,z,w,d) {
    this.chain([[x,z],[x+w,z],[x+w,z+d],[x,z+d],[x,z]],true)
  }
}

function survey() {
  if (plan?.edition === edition && plan.seed === G.seed) return plan
  const { houses, walls } = sheetFor(G.seed)
  const paths = Object.fromEntries(['house','great','wall'].map(k=>[k,new PlatePath()]))
  const ridge = new PlatePath(), spine = new PlatePath(), hips = new PlatePath()
  for (const {box:[x,X,z,Z]} of houses) {
    const large = Math.min(X-x,Z-z)>12
    paths[large?'great':'house'].rect(x,z,X-x,Z-z)
    if(large) roof(spine,hips,{x,X,z,Z},.5)
    else roof(ridge,null,{x,X,z,Z},.24)
  }
  for (const [x,X,z,Z] of walls) paths.wall.rect(x,z,X-x,Z-z)
  for(const id of ['city','bank']){
    const {plots,buildings,walls:curtain}=quarter(id)
    for(const p of plots){
      paths.house.chain(corners(p),true)
      ridge.moveTo(p.x-p.s*p.b,p.z-p.c*p.b)
      ridge.lineTo(p.x+p.s*p.b,p.z+p.c*p.b)
    }
    for(const p of buildings)paths.great.chain(corners(p),true)
    for(const p of curtain)paths.wall.chain(corners(p),true)
  }
  const ground = new PlatePath()
  for (const [x,X,z,Z] of surfaces) ground.rect(x,z,X-x,Z-z)
  for (const {points,width,survey} of roads)if(survey){
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[X,Z]=points[i]
      const k=width/(2*hypot(X-x,Z-z))
      if(!Number.isFinite(k))continue
      const a=(x-X)*k, b=(Z-z)*k
      ground.chain([[x+b,z+a],[X+b,Z+a],[X-b,Z-a],[x-b,z-a]],true)
    }
  }
  const labels = stops.map(({name,point:[x,z]})=>({t:name,x,z,k:'place'}))
  labels.push({t:'Thames',x:south.x+river/2,z:axis+22,a:PI/2,k:'water'})
  for(const {name,points} of roads) {
    const [x,z]=points[0], [X,Z]=points.at(-1)
    if(hypot(X-x,Z-z)>26)labels.push({t:name,x:(x+X)/2,z:(z+Z)/2,a:atan2(Z-z,X-x),k:'lane'})
  }
  for (const q of houses) if(q.door && q.name && q.name!=='Private house')
    labels.push({t:q.name,x:q.door[0],z:q.door[1],k:'door'})

  // The Thames between Paul's Wharf and Bankside's quay: both banks, and
  // the water ruled in long uneven lines as an engraver cuts it.
  let streets, crossings
  let water = null,
    waves = null,
    banks = null,
    boats = null
  {
    const lo = south.x,
      hi = wharfEdge,
      a = city.z,
      b = city.Z
    streets = new PlatePath()
    for (const s of roads) streets.chain(s.points)
    crossings = new PlatePath()
    for (const p of shelves) crossings.chain(p,true)
    for (const {outer,inner} of arenas) {
      paths.great.chain(outer,true)
      paths.great.chain([...inner].reverse(),true)
    }
    crossings.rect(lo, bridgeZ - bridgeHalf, river, bridgeHalf * 2)
    for (let i=1; i<spans; i++) for (const side of [-1,1]) {
      const x = lo+i*bay, z = bridgeZ + side*bridgeHalf
      crossings.moveTo(x-1,z)
      crossings.lineTo(x,z+side*4)
      crossings.lineTo(x+1,z)
    }
    for (const { z } of landings) crossings.rect(hi-6.5, z-landingHalf, 6.5, landingHalf*2)
    crossings.rect(hi-6.5,axis-1.5,6.5,3)
    for (const u of [0,29]) crossings.rect(lo,south.z+u-1.53,8,3.06)
    water = new PlatePath()
    water.rect(lo, a, hi - lo, b - a)
    for(const p of quarter('city').ditches)water.chain(corners(p),true)
    banks = new PlatePath()
    for (const x of [lo, hi]) {
      banks.chain([[x,a],[x,b]])
    }
    waves = new PlatePath()
    const rows = 11
    for (let i = 1; i < rows; i++) {
      const x = lo + ((hi - lo) * i) / rows
      // Broken strokes of differing length, each with a slow swell.
      for (let z = a + ((i * 37) % 23); z < b; ) {
        const run = 16 + mod(i * 53 + Math.floor(z), 29)
        for (let u = 0; u <= run; u += 2) {
          const zz = z + u,
            xx = x + 0.75 * sin(zz * 0.31 + i * 1.7)
          if (u) waves.lineTo(xx, zz)
          else waves.moveTo(xx, zz)
        }
        z += run + 5 + mod(i * 17 + Math.floor(z), 13)
      }
    }
    // A few wherries on the water, as the old plans of London show them.
    boats = new PlatePath()
    for (const [u, z, lean] of [
      [0.3, axis - 96, 0.5],
      [0.62, axis - 44, -0.3],
      [0.42, axis + 71, 0.2],
      [0.74, axis + 128, 0.6],
      [0.2, axis + 176, -0.5],
    ]) {
      const x = lo + (hi - lo) * u,
        c = cos(lean),
        d = sin(lean)
      // A hull seven metres long, pointed at both ends, with its thwart.
      const hull = [
        [0, -3.6],
        [0.85, -1.2],
        [0.85, 1.4],
        [0, 3.4],
        [-0.85, 1.4],
        [-0.85, -1.2],
      ]
      hull.forEach(([i, k], n) => {
        const X = x + i * c + k * d,
          Z = z - i * d + k * c
        if (n) boats.lineTo(X, Z)
        else boats.moveTo(X, Z)
      })
      boats.closePath()
      boats.moveTo(x - 0.85 * c, z + 0.85 * d)
      boats.lineTo(x + 0.85 * c, z - 0.85 * d)
    }
  }

  for (const l of labels) {
    if (l.a!=null) l.a=direction(l.x,l.z,l.a)
    ;[l.x,l.z]=project(l.x,l.z)
  }
  plan = {edition,seed:G.seed,paths,ridge,spine,hips,water,waves,crossings,streets,
    banks,boats,ground,labels,north:PI/2}
  return plan
}

// ---- Drawing.

// The hatching of the houses, as small tiles. A tile is cut for the
// screen's own pixels and laid in the world's numbers, so the lines keep
// their spacing at any scale and turn with the plate.
const tiles = {}
function hatch(g, name, dpr, s) {
  const key = name + dpr
  if (!tiles[key]) {
    const [step, weight, alpha, crossed] = {
      house: [4.6, 0.6, 0.46, false],
      great: [5.2, 0.55, 0.36, true],
      mass: [6.4, 0.55, 0.2, false],
    }[name]
    const n = Math.round(step * dpr),
      c = document.createElement('canvas')
    c.width = c.height = n
    const t = c.getContext('2d')
    t.strokeStyle = gold(alpha)
    t.lineWidth = weight * dpr
    t.beginPath()
    for (const o of [-n, 0, n]) {
      t.moveTo(o, n)
      t.lineTo(o + n, 0)
      if (crossed) {
        t.moveTo(o, 0)
        t.lineTo(o + n, n)
      }
    }
    t.stroke()
    tiles[key] = g.createPattern(c, 'repeat')
  }
  tiles[key].setTransform(new DOMMatrix().scale(1 / (s * dpr)))
  return tiles[key]
}

const fonts = {
  great: (n) => n * 1.38 + 'px Fell, Georgia, serif',
  street: (n) => n + 'px Fell, Georgia, serif',
  water: (n) => 'italic ' + n * 1.9 + 'px Quill, Georgia, serif',
  lane: (n) => 'italic ' + n * 1.22 + 'px Quill, Georgia, serif',
  place: (n) => 'italic ' + n * 1.3 + 'px Quill, Georgia, serif',
  door: (n) => 'italic ' + n * 1.22 + 'px Quill, Georgia, serif',
}
fonts.village = (n) => n * 1.32 + 'px Fell, Georgia, serif'
const spacing = { great: 0.34, street: 0.24, water: 0.62 }

const villageLabel = ({ name, at: [x, z] }) => ({ t: name, x, z, k: 'village' })
// The country round London, in the same gold as the streets.
function fields(g, land, px, dpr, s) {
  g.save()
  g.clip(limits().outside, 'evenodd')
  for (const q of land.parts) {
    g.fillStyle = hatch(g, 'mass', dpr, s)
    g.fill(q.wood)
    g.fillStyle = gold(0.045)
    for (const k of ['wood', 'corn', 'garden']) g.fill(q[k])
    g.strokeStyle = gold(0.42)
    g.lineWidth = 0.8 * px
    g.stroke(q.hedge)
    g.strokeStyle = 'rgba(120,150,170,0.5)'
    g.stroke(q.ditch)
    g.fillStyle = gold(0.3)
    g.beginPath()
    for (const [n, e, k] of q.trees) {
      g.moveTo(n + 2.6 * k, e)
      g.arc(n, e, 2.6 * k, 0, TAU)
    }
    g.fill()
  }
  for (const r of land.river) {
    g.fillStyle = 'rgba(120,150,170,0.12)'
    g.fill(r.water)
    g.strokeStyle = gold(0.3)
    g.lineWidth = 0.75 * px
    g.stroke(r.waves)
    g.strokeStyle = gold(0.9)
    g.lineWidth = 1.5 * px
    g.stroke(r.banks)
  }
  for (const r of land.roads) {
    // A dark road between two pale edges. A footpath is a broken line.
    g.strokeStyle = gold(r.foot ? 0.6 : 0.72)
    g.lineWidth = r.foot ? 0.9 * px : r.width + 2 * px
    if (r.foot) g.setLineDash([4 * px, 4 * px])
    g.stroke(r.path)
    g.setLineDash([])
    if (r.foot) continue
    g.strokeStyle = 'rgba(52,41,35,1)'
    g.lineWidth = Math.max(0.6 * px, r.width)
    g.stroke(r.path)
  }
  for (const q of land.parts) {
    g.fillStyle = 'rgba(120,150,170,0.35)'
    g.fill(q.pond)
    for (const [k, weight] of [['roof', 0.86], ['great', 1]]) {
      g.fillStyle = 'rgba(52,41,35,1)'
      g.fill(q[k])
      g.fillStyle = gold(0.22)
      g.fill(q[k])
      g.strokeStyle = gold(weight)
      g.lineWidth = (k === 'great' ? 1.3 : 0.8) * px
      g.stroke(q[k])
    }
  }
  g.restore()
}

// One plate: the ground, the map, the names, Will, the errand and the rim.
// `size` is the plate across in CSS pixels. `soft` is 0 to 1, how far the
// names and marks have come up: they follow the rim as the glass opens.
function plate(g, size, dpr, v, t, opt = {}) {
  const p = survey()
  const r = size / 2,
    band = max(11.5, r * 0.072),
    rim = r - band - 1.5
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  g.clearRect(0, 0, size, size)
  g.lineJoin = g.lineCap = 'round'

  // The map itself, in the world's numbers.
  g.save()
  g.beginPath()
  g.arc(r, r, rim, 0, TAU)
  g.clip()
  g.translate(r, r)
  g.rotate(v.turn)
  g.scale(v.s, v.s)
  g.translate(-v.x, -v.z)
  const px = 1 / v.s
  const near = clamp((v.s - 1.25) / 0.9, 0, 1)
  if (p.ground) {
    // The rest of the city, ruled faintly over everything, then the
    // ground Will may walk and the river cut clear of it.
    const span = (r / v.s) * 1.05
    g.fillStyle = hatch(g, 'mass', dpr, v.s)
    g.fillRect(v.x - span, v.z - span, span * 2, span * 2)
    g.globalCompositeOperation = 'destination-out'
    g.fillStyle = '#000'
    g.fill(p.ground)
    if (p.water) g.fill(p.water)
    // Whatever is built stands on clean ground and is ruled once.
    g.fill(p.paths.house)
    g.fill(p.paths.great)
    if (opt.land) g.fill(limits().outside, 'evenodd')
    g.globalCompositeOperation = 'source-over'
  }
  if (p.water) {
    g.fillStyle = 'rgba(120,150,170,0.075)'
    g.fill(p.water)
    g.strokeStyle = gold(0.3)
    g.lineWidth = 0.75 * px
    g.stroke(p.waves)
    g.strokeStyle = gold(0.9)
    g.lineWidth = 1.5 * px
    g.stroke(p.banks)
    g.fillStyle = dark + '0.9)'
    g.fill(p.boats)
    g.strokeStyle = gold(0.8)
    g.lineWidth = 0.9 * px
    g.stroke(p.boats)
    g.fillStyle = dark + '0.98)'
    g.fill(p.crossings)
    g.strokeStyle = gold(.88)
    g.stroke(p.crossings)
    g.strokeStyle = gold(.085)
    g.lineWidth = 3.45
    g.stroke(p.streets)
    g.strokeStyle = gold(.23)
    g.lineWidth = .66*px
    g.stroke(p.streets)
  }
  g.fillStyle = gold(0.13)
  g.fill(p.paths.wall)
  g.strokeStyle = gold(0.3)
  g.lineWidth = 0.6 * px
  g.stroke(p.paths.wall)

  g.fillStyle = gold(0.1)
  g.fill(p.paths.house)
  g.fillStyle = hatch(g, 'house', dpr, v.s)
  g.fill(p.paths.house)
  g.strokeStyle = gold(0.86)
  g.lineWidth = (0.7 + 0.25 * near) * px
  g.stroke(p.paths.house)
  if (near > 0) {
    g.strokeStyle = cream(0.62 * near)
    g.lineWidth = 0.8 * px
    g.stroke(p.ridge)
  }

  g.fillStyle = gold(0.16)
  g.fill(p.paths.great)
  g.fillStyle = hatch(g, 'great', dpr, v.s)
  g.fill(p.paths.great)
  g.strokeStyle = cream(0.95)
  g.lineWidth = 1.3 * px
  g.stroke(p.paths.great)
  g.strokeStyle = cream(0.8)
  g.lineWidth = 1 * px
  g.stroke(p.spine)
  g.strokeStyle = cream(0.45)
  g.lineWidth = 0.75 * px
  g.stroke(p.hips)
  if (opt.land) fields(g, opt.land, px, dpr, v.s)

  g.restore()

  // Behind it all the ground: smoked glass, a little of the street showing through.
  g.save()
  g.globalCompositeOperation = 'destination-over'
  const ground = g.createRadialGradient(r, r * 0.86, 0, r, r, r)
  ground.addColorStop(0, 'rgba(46,36,31,' + (opt.solid ? 0.97 : 0.92) + ')')
  ground.addColorStop(0.72, 'rgba(28,22,20,' + (opt.solid ? 0.98 : 0.95) + ')')
  ground.addColorStop(1, 'rgba(16,12,11,0.98)')
  g.fillStyle = ground
  g.beginPath()
  g.arc(r, r, r - 0.75, 0, TAU)
  g.fill()
  g.restore()

  // From the world to the page.
  const c = cos(v.turn),
    s = sin(v.turn)
  const at = (x, z) => {
    const dx = (x - v.x) * v.s,
      dz = (z - v.z) * v.s
    return [r + dx * c - dz * s, r + dx * s + dz * c]
  }
  const soft = opt.soft ?? 1
  const n = opt.type || 10

  // The names. Each fades as it nears the rim, and the lesser give way
  // where they would lie over a greater one, over Will or over the errand.
  const taken = []
  const clear = (x, y, w, h) => !taken.some((b) => x - w < b[2] && x + w > b[0] && y - h < b[3] && y + h > b[1])
  const take = (x, y, w, h) => taken.push([x - w, y - h, x + w, y + h])
  // Will, and the errand's star with the name beside it, are placed first.
  // `busy` is what a street's name slides along its street to clear: a
  // spot on the page and the room to leave round it.
  const busy = []
  let star = null
  const me = opt.will && at(opt.will.x, opt.will.z)
  if (me) {
    take(...me, 13, 13)
    busy.push([...me, 15])
  }
  if (opt.quest && soft > 0.05) {
    // Past the rim the star waits at the edge.
    let [x, y] = at(...project(opt.quest.x, opt.quest.z))
    const far = hypot(x - r, y - r),
      out = far > rim - 12
    if (out) {
      x = r + ((x - r) / far) * (rim - 9)
      y = r + ((y - r) / far) * (rim - 9)
    }
    star = { x, y, out, name: out ? '' : opt.quest.name, side: 1 }
    take(x, y, 10, 10)
    if (star.name) {
      g.font = fonts.place(n)
      g.letterSpacing = '0px'
      const half = g.measureText(star.name).width / 2
      // The name stands on the side of the star away from Will.
      if (me && me[0] > x && me[0] - x < half * 2 + 30 && Math.abs(me[1] - y) < 18) star.side = -1
      const mid = x + star.side * (12 + half)
      take(mid, y, half + 3, n * 0.8)
      busy.push([mid - star.side * 6, y, half + 12])
    } else busy.push([x, y, 11])
  }
  g.save()
  g.beginPath()
  g.arc(r, r, rim, 0, TAU)
  g.clip()
  g.textBaseline = 'middle'
  g.textAlign = 'center'
  for (const l of opt.land ? [...opt.land.names.map(villageLabel), ...p.labels] : p.labels) {
    const minor = l.k === 'lane' || l.k === 'door',
      least = minor ? 1.6 : l.k === 'place' ? 1.45 : 0
    const [x, y] = at(l.x, l.z)
    const far = hypot(x - r, y - r)
    const show = clamp((rim - far - (minor ? 14 : 6)) / 26, 0, 1) * soft * clamp((v.s - least) / 0.3, 0, 1)
    if (show <= 0.02) continue
    const upright = l.k === 'place' || l.k === 'door' || l.k === 'village'
    let a = upright ? 0 : v.turn + l.a
    a = atan2(sin(a), cos(a))
    let left = !!l.left
    if (a > PI / 2 + 0.01 || a < -PI / 2 - 0.01) {
      a += PI
      left = false
    }
    g.font = fonts[l.k](n)
    g.letterSpacing = (spacing[l.k] || 0) * n + 'px'
    const text = l.k === 'great' || l.k === 'street' ? l.t.toUpperCase() : l.t
    const wide = g.measureText(text).width / 2,
      tall = n * 0.72
    // The middle of the words on the page: above or under a mark, or
    // beginning beside the street.
    const under = l.hx === undefined ? l.under : l.hx * s + l.hz * c > 0
    const dy = upright ? (under ? 1 : -1) * (n * 0.95 + 3) : 0,
      along = left ? wide : 0,
      mx = x + cos(a) * along - sin(a) * dy,
      my = y + sin(a) * along + cos(a) * dy,
      w = Math.abs(cos(a)) * wide + Math.abs(sin(a)) * tall + 3,
      h = Math.abs(sin(a)) * wide + Math.abs(cos(a)) * tall + 2
    let room = clear(mx, my, w, h),
      sx = mx,
      sy = my
    // A name with other lines to stand on takes the first that is free.
    for (const x2 of l.or || []) {
      if (room) break
      const [ox, oy] = at(x2, l.z)
      sx = mx + ox - x
      sy = my + oy - y
      room = clear(sx, sy, w, h)
    }
    if (!room && l.run) {
      // A street's name moves along the street to stand clear of Will and
      // the errand, by the least it can within the street's length.
      const ux = cos(a),
        uy = sin(a),
        ends = l.run.map((z) => at(l.x, z)).map(([ex, ey]) => (ex - mx) * ux + (ey - my) * uy),
        lo = min(...ends) + wide,
        hi = max(...ends) - wide
      let least = Infinity
      for (const [bx, by, round] of busy) {
        const t = (bx - mx) * ux + (by - my) * uy
        for (const d of [t - wide - round - 2, t + wide + round + 2]) {
          if (d < lo || d > hi || Math.abs(d) >= least || !clear(mx + ux * d, my + uy * d, w, h)) continue
          least = Math.abs(d)
          sx = mx + ux * d
          sy = my + uy * d
          room = true
        }
      }
    }
    g.save()
    g.globalAlpha = show
    if (upright) {
      // A small mark at the spot, whether or not there is room for its name.
      g.fillStyle = cream(0.95)
      g.strokeStyle = dark + '0.9)'
      g.lineWidth = 2
      g.beginPath()
      if (l.k === 'door') {
        g.moveTo(x, y - 3.2)
        g.lineTo(x + 3.2, y)
        g.lineTo(x, y + 3.2)
        g.lineTo(x - 3.2, y)
        g.closePath()
      } else g.arc(x, y, 2.1, 0, TAU)
      g.stroke()
      g.fill()
    }
    if (room) {
      take(sx, sy, w, h)
      g.translate(sx, sy)
      g.rotate(a)
      g.lineWidth = n * 0.34
      g.strokeStyle = dark + '0.82)'
      g.strokeText(text, 0, 0)
      g.fillStyle = l.k === 'water' ? gold(0.62) : l.k === 'great' ? cream(1) : l.k === 'street' ? cream(0.9) : cream(0.84)
      g.fillText(text, 0, 0)
    }
    g.restore()
  }
  g.letterSpacing = '0px'
  g.restore()

  // The errand: a star where it leads.
  if (star) {
    const { x, y, out } = star
    const k = (out ? 4.6 : 6.4) * (1 + 0.13 * sin(t * 3.1))
    g.save()
    g.globalAlpha = soft
    g.translate(x, y)
    g.rotate(sin(t * 0.9) * 0.16)
    g.beginPath()
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4,
        d = i % 2 ? k * 0.3 : k
      g.lineTo(sin(a) * d, -cos(a) * d)
    }
    g.closePath()
    g.strokeStyle = dark + '0.9)'
    g.lineWidth = 2.4
    g.stroke()
    g.fillStyle = '#ffe9b4'
    g.fill()
    if (star.name) {
      g.font = fonts.place(n)
      g.textAlign = star.side > 0 ? 'left' : 'right'
      g.textBaseline = 'middle'
      g.lineWidth = n * 0.34
      g.rotate(-sin(t * 0.9) * 0.16)
      g.strokeText(star.name, star.side * 12, 0)
      g.fillText(star.name, star.side * 12, 0)
    }
    g.restore()
  }

  // Will: a dart the way he looks, in the one red of the compass.
  if (opt.will) {
    const [x, y] = at(opt.will.x, opt.will.z)
    if (hypot(x - r, y - r) < rim - 4) {
      const beat = (t * 0.55) % 1
      g.save()
      g.translate(x, y)
      g.strokeStyle = gold(0.55 * (1 - beat) * soft)
      g.lineWidth = 1
      g.beginPath()
      g.arc(0, 0, 7 + beat * 13, 0, TAU)
      g.stroke()
      g.rotate(v.turn + opt.will.yaw)
      g.beginPath()
      g.moveTo(0, -8.4)
      g.lineTo(5.4, 6)
      g.lineTo(0, 2.9)
      g.lineTo(-5.4, 6)
      g.closePath()
      g.strokeStyle = dark + '0.95)'
      g.lineWidth = 3.2
      g.stroke()
      g.fillStyle = red
      g.fill()
      g.strokeStyle = cream(0.95)
      g.lineWidth = 1
      g.stroke()
      g.restore()
    }
  }

  // The glass darkens a little toward its edge.
  const shade = g.createRadialGradient(r, r, rim * 0.55, r, r, rim)
  shade.addColorStop(0, 'rgba(12,9,9,0)')
  shade.addColorStop(1, 'rgba(12,9,9,0.5)')
  g.fillStyle = shade
  g.beginPath()
  g.arc(r, r, rim, 0, TAU)
  g.fill()

  // The rim: the ring of the compass, its marks, and north in red.
  const top = v.turn + p.north
  g.save()
  g.translate(r, r)
  g.strokeStyle = gold(0.95)
  g.lineWidth = 1.15
  g.beginPath()
  g.arc(0, 0, r - 1, 0, TAU)
  g.stroke()
  g.lineWidth = 0.7
  g.beginPath()
  g.arc(0, 0, rim + 0.5, 0, TAU)
  g.stroke()
  g.rotate(top)
  g.beginPath()
  const marks = r > 200 ? 72 : 32
  for (let i = 0; i < marks; i++) {
    const a = (i * TAU) / marks,
      long = i % (marks / 8) === 0,
      cardinal = i % (marks / 4) === 0
    if (cardinal) continue
    const d = band * (long ? 0.56 : 0.3)
    g.moveTo(sin(a) * (rim + 0.5), -cos(a) * (rim + 0.5))
    g.lineTo(sin(a) * (rim + 0.5 + d), -cos(a) * (rim + 0.5 + d))
  }
  g.strokeStyle = gold(0.8)
  g.lineWidth = 0.8
  g.stroke()
  g.font = band * 0.82 + 'px Fell, Georgia, serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  ;['N', 'E', 'S', 'W'].forEach((letter, i) => {
    g.save()
    g.rotate((i * PI) / 2)
    g.translate(0, -(rim + band / 2 + 0.9))
    // Each letter stands upright on the page.
    g.rotate(-(top + (i * PI) / 2))
    g.fillStyle = i ? gold(0.82) : cream(1)
    g.fillText(letter, 0, band * 0.06)
    g.restore()
  })
  // The north point, just inside the ring.
  g.beginPath()
  g.moveTo(0, -(rim - 0.5))
  g.lineTo(band * 0.36, -(rim - band * 0.78))
  g.lineTo(-band * 0.36, -(rim - band * 0.78))
  g.closePath()
  g.fillStyle = red
  g.fill()
  g.strokeStyle = cream(0.9)
  g.lineWidth = 0.7
  g.stroke()
  g.restore()
}

const spot = vec()
// Where Will is and the way the camera looks. On the water his place is the boat's.
const where = () => {
  const at = G.ride ? G.will.root.getWorldPosition(spot) : G.p
  return { x: at.x, z: at.z, yaw: G.yaw }
}
const errand = () => (G.city && !$('hue').hidden ? G.city.quest?.() || shopErrand() : null)
// The errand to the bookshop leads to its door.
const shopErrand = () =>
  $('task').textContent === 'White Greyhound' ? { x: greyhound[0], z: greyhound[1], name: 'White Greyhound' } : null

function fit(canvas, size) {
  const dpr = min(devicePixelRatio || 1, 2)
  const n = Math.round(size * dpr)
  if (canvas.width !== n) canvas.width = canvas.height = n
  return dpr
}

// ---- The glass in the compass.

let button,
  glass,
  glassOpen = false,
  glassShut = 0,
  glassOpened = 0

function openGlass(on) {
  if (glassOpen === on) return
  glassOpen = on
  button.classList.toggle('open', on)
  if (on) {
    glassOpened = performance.now()
    // The name of the place moves aside. If that would carry it under the
    // keys, they stand down while the glass is open.
    const name = $('where').lastElementChild.getBoundingClientRect(),
      keys = $('legend').getBoundingClientRect(),
      c = button.offsetWidth
    document.body.classList.toggle('charted', keys.width > 0 && name.right + c * 2.6 + 18 > keys.left)
  } else {
    glassShut = performance.now()
    document.body.classList.remove('charted')
  }
}

// Whether anything outside London falls within the glass.
const near = ([x, z], r) => [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([i, j]) => beyond(x + i * r, z + j * r) > 0)

// What the glass shows of it, looked up afresh every dozen metres.
let land = null, landKey = ''
function landAt([x, z], r) {
  const a = Math.round(x / 12) * 12, b = Math.round(z / 12) * 12, k = a + ',' + b + ',' + Math.ceil(r / 20)
  if (k !== landKey) {
    landKey = k
    land = countryside(a, b, Math.ceil(r / 20) * 20 + 14)
  }
  return land
}

function drawGlass(t) {
  const now = performance.now()
  if (!glassOpen && now - glassShut > 520) return
  const size = glass.offsetWidth
  if (!size) return
  const dpr = fit(glass, size)
  const local = where()
  const point = toAtlas(G.place.id,local.x,local.z)
  const [x,z] = project(...point)
  const me = {x,z,yaw:direction(...point,bearing(G.place.id,local.yaw))+PI/2}
  const r = size / 2,
    rim = r - max(11.5, r * 0.072) - 1.5
  const home = G.place.id === 'city' || G.place.id === 'bank', open = home ? spread(...point) : 0
  const far = reach + (wide - reach) * open * open * (3 - 2 * open)
  plate(glass.getContext('2d'), size, dpr, { x: me.x, z: me.z, s: rim / far, turn: -me.yaw }, t, {
    land: home && near(point, far) ? landAt(point, far) : null,
    will: me,
    quest: atlas.direction() || errand(),
    type: clamp(size / 27, 8.6, 10.5),
    soft: glassOpen ? clamp((now - glassOpened - 160) / 300, 0, 1) : clamp(1 - (now - glassShut) / 180, 0, 1),
  })
}

// The circular glass stays on the HUD. The large sheet covers all districts.
let atlas
export function startMap() {
  button = $('chart')
  glass = $('glass')
  document.fonts?.load('12px Fell')
  document.fonts?.load('italic 12px Quill')
  button.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'touch') openGlass(true)
  })
  button.addEventListener('pointerleave', () => openGlass(false))
  button.addEventListener('focus', () => {
    if (button.matches(':focus-visible')) openGlass(true)
  })
  button.addEventListener('blur', () => openGlass(false))
  atlas = createAtlas(where,errand)
  button.title = 'Map of London and its environs'
  button.setAttribute('aria-label',button.title)
  button.onclick = () => {
    openGlass(false)
    atlas.openMap()
  }
}

// The gold mark on the rim of the compass: which way the errand lies, or the
// next turn of the way he asked for.
let marked = ''
function lead() {
  const to = atlas.direction() || errand(),
    at = where(),
    [x, z] = toAtlas(G.place.id, at.x, at.z),
    near = !to || Math.hypot(to.x - x, to.z - z) < 4
  const turned = near ? '' : 'rotate(' + (((atan2(to.z - z, to.x - x) - bearing(G.place.id, at.yaw)) * 180) / PI).toFixed(1) + ')'
  if (turned === marked) return
  marked = turned
  $('lead').setAttribute('visibility', near ? 'hidden' : 'visible')
  if (!near) $('lead').setAttribute('transform', turned)
}
// Each frame of play.
export function chart() {
  lead()
  drawGlass(G.t)
  atlas.tick()
}
