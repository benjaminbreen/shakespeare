// The ground of the country: square sheets, fine near Will and coarse far
// off, with the roads laid over them. A sheet is built a few rows at a time.
// Until all four parts of a sheet are ready the whole one stays, so there is
// never a hole in the ground.
import * as T from 'three'
import { rooted } from '../world/still.js'
import { stocks, wet } from '../places/craft.js'
import { warm } from '../world/chunks.js'
import { dish, muddy } from './villages.js'
import { lie, beyond, bankside, swell, smooth, city, bank } from './lie.js'
import { around, fieldAt } from './fields.js'
import { stretches, roadOff } from './places.js'

const { floor, hypot, max, min, abs, ceil } = Math

// The finest sheet, how many times it may double, and squares to a side.
const small = 64, levels = 5, grid = 32
export const reach = 2300
// How a use shows in the ground. The number is read by the shader; the
// colour is its look from far off, in linear light.
export const covers = {
  pasture: [0, [0.172, 0.174, 0.068]], green: [0, [0.18, 0.19, 0.07]], stubble: [1, [0.42, 0.335, 0.165]], plough: [2, [0.158, 0.108, 0.07]],
  winter: [3, [0.172, 0.158, 0.07]], fallow: [4, [0.232, 0.196, 0.098]], wood: [5, [0.128, 0.09, 0.044]], common: [6, [0.17, 0.135, 0.066]],
  garden: [7, [0.13, 0.122, 0.058]], meadow: [8, [0.158, 0.196, 0.062]], marsh: [9, [0.14, 0.165, 0.072]], hops: [10, [0.2, 0.166, 0.088]], orchard: [8, [0.155, 0.186, 0.064]],
}
const grass = covers.pasture[1]

const inTown = `
uniform vec4 townNorth,townSouth;
bool inTown(vec2 p){
  return (p.x>townNorth.x&&p.x<townNorth.y&&p.y>townNorth.z&&p.y<townNorth.w)||(p.x>townSouth.x&&p.x<townSouth.y&&p.y>townSouth.z&&p.y<townSouth.w);
}
`
const edge = 0.4
const town = {
  townNorth: { value: new T.Vector4(city.x + edge, city.X - edge, city.z + edge, city.Z - edge) },
  townSouth: { value: new T.Vector4(bank.x + edge, bank.X + edge, bank.z + edge, bank.Z - edge) },
}

// Near sheets take the town's own ground (places/craft.js), with ploughland,
// stubble and the rest laid into its grass.
let near = null, far = null, track = null, lane = null
function materials() {
  if (near) return
  const base = stocks().ground, noise = stocks().noise
  near = base.clone()
  near.bumpMap = null
  near.onBeforeCompile = (s) => {
    base.onBeforeCompile(s)
    Object.assign(s.uniforms, town)
    s.vertexShader = 'attribute vec4 crop; varying vec4 vCrop;\n' + s.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCrop=crop;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv=(modelMatrix*vec4(position,1.)).xz/2.4;\n#endif')
    s.fragmentShader = 'varying vec4 vCrop;\n' + inTown + s.fragmentShader
      .replace('vec2 yard=mortar.xz;', 'vec2 yard=mortar.xz; if(inTown(yard)) discard;')
      .replace(
        'diffuseColor.rgb=mix(soil,soil*vec3(.36,.33,.3),pool)*(1.-.2*waterFilm);',
        `float tilled=0.,ridge=0.;
       if(vCrop.z>.01){
         // Along the furrow and across it.
         vec2 run=normalize(vCrop.xy+vec2(1e-4,0.));
         float over=dot(yard,vec2(-run.y,run.x))+.35*broad+.05*blot,down=dot(yard,run);
         float fine_=1.-smoothstep(.05,.22,fwidth(over)),wide_=1.-smoothstep(.8,3.,fwidth(over));
         float kind=floor(vCrop.w+.5);
         float line=sin(over*20.9)*fine_,land=cos(over*.92);
         float clod=.6*hum(powder,skew*1.9)+.5*fleck;
         vec3 crop=vec3(.17,.12,.075);
         if(kind<1.5){
           // Stubble: cut straw in rows, weeds coming between.
           float row=smoothstep(-.2,.7,line+.5*fleck);
           crop=mix(vec3(.25,.19,.1),vec3(.52,.42,.21),.45+.4*row*fine_+.12*fine)*(1.+.12*broad+.1*fleck);
           crop=mix(crop,vec3(.15,.17,.055),smoothstep(.35,1.1,blot+.7*fine-.2*row)*.75);
           ridge=.012*row*fine_;
         }else if(kind<2.5){
           // Fresh plough: slices laid over, pale along the top as they dry.
           crop=vec3(.158,.108,.07)*(1.+.42*line+.2*clod+.14*land*wide_)*(1.+.16*broad);
           crop=mix(crop,crop*vec3(1.35,1.3,1.22),smoothstep(.2,.9,line)*.5);
           ridge=.05*line+.02*clod*fine_;
         }else if(kind<3.5){
           // Winter corn in the blade, sown by hand and so in no rows: a
           // green haze over the brown, thin in the furrows between lands.
           float up=smoothstep(-.75,.9,.7*fleck+.5*fine+.55*blot+.35*broad+.3*land*wide_-.1)*.62;
           crop=mix(vec3(.19,.138,.09)*(1.+.24*clod+.1*land*wide_),vec3(.125,.185,.05)*(1.+.2*fleck),up);
           ridge=.014*line+.012*clod*fine_;
         }else if(kind<4.5){
           crop=mix(vec3(.2,.15,.085),vec3(.24,.225,.1),smoothstep(-.5,.5,blot+.6*fine))*(1.+.14*fleck+.08*land*wide_);
           ridge=.012*clod*fine_;
         }else if(kind<5.5){
           // Leaf mould and this year's leaves.
           crop=mix(vec3(.085,.058,.03),vec3(.27,.155,.055),smoothstep(-.4,.8,fleck+.5*fine));
           crop=mix(crop,vec3(.36,.22,.06),smoothstep(.55,.95,hum(powder,skew*4.1))*.6*close);
           crop=mix(crop,vec3(.075,.105,.03),smoothstep(.3,.9,blot-.3*broad)*.6);
           ridge=.012*fleck;
         }else if(kind<6.5){
           crop=mix(vec3(.17,.17,.066),vec3(.145,.085,.066),smoothstep(-.1,.5,blot+.4*broad));
           crop=mix(crop,vec3(.26,.14,.05),smoothstep(.25,.8,broad-.5*blot+.3*fine)*.8)*(1.+.2*fleck+.12*fine);
           ridge=.02*fleck;
         }else if(kind<7.5){
           // Beds a rod wide with a path between.
           float bed=smoothstep(-.75,-.45,cos(over*2.1)),row=smoothstep(-.1,.7,sin(over*11.5)*fine_+.6*hum(powder,vec2(over*1.1,down*1.7)));
           float sort=fract(sin(floor(over/2.99+.5)*12.9+floor(down/17.)*7.7)*437.5);
           vec3 leaf_=mix(vec3(.1,.17,.06),mix(vec3(.17,.23,.13),vec3(.14,.2,.04),step(.5,sort)),step(.25,sort));
           crop=mix(vec3(.16,.12,.08),mix(vec3(.12,.084,.056),leaf_,row*step(.16,sort)*.85),bed)*(1.+.16*clod);
           ridge=.05*bed+.03*row*bed;
         }else if(kind<8.5){
           crop=mix(vec3(.15,.185,.055),vec3(.19,.2,.07),smoothstep(-.5,.5,blot+.4*fine))*(1.+.12*fleck+.1*broad);
           ridge=.006*fleck;
         }else if(kind<9.5){
           crop=mix(vec3(.17,.17,.07),vec3(.1,.13,.05),smoothstep(-.3,.4,broad+.6*blot))*(1.+.16*fleck);
           float slack=smoothstep(.62,.7,.6*blot+.45*broad+.16*fine+.18*waterFilm);
           pool=max(pool,slack*vCrop.z); shore=max(shore,smoothstep(.3,.6,.6*blot+.45*broad)*vCrop.z);
           ridge=.012*fleck;
         }else{
           crop=mix(vec3(.21,.155,.095),vec3(.17,.17,.066),smoothstep(-.4,.5,cos(over*3.1)+.6*fine))*(1.+.16*clod);
           ridge=.05*cos(over*3.1);
         }
         tilled=smoothstep(.12,.62,vCrop.z+.16*blot+.1*fine);
         soil=mix(soil,crop,tilled);
         turf*=1.-tilled;
       }
       diffuseColor.rgb=mix(soil,soil*vec3(.36,.33,.3),pool)*(1.-.2*waterFilm);
       // The town's own grass is laid to be seen between houses. Out in the
       // open the same green is given more light.
       vec2 off1=max(max(townNorth.xz-yard,yard-townNorth.yw),0.);
       float clearOf=smoothstep(0.,45.,yard.x<townNorth.x?45.:length(off1));
       diffuseColor.rgb*=1.+clearOf*mix(.62,.3,tilled)*vec3(1.06,.96,.98);`)
      .replace('+.05*flint.y*(1.-turf);', '*(1.-tilled)+.05*flint.y*(1.-turf)*(1.-tilled)+ridge*tilled;')
  }
  near.customProgramCacheKey = () => 'country-near-5'
  near.name = 'Country ground'

  // From far off: the colour of each field, broken up a little.
  far = new T.MeshLambertMaterial({ vertexColors: true })
  far.name = 'Country ground, far off'
  far.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, town, { powder: { value: noise }, waterFilm: wet })
    s.vertexShader = 'varying vec2 vYard;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvYard=(modelMatrix*vec4(position,1.)).xz;')
    s.fragmentShader = 'varying vec2 vYard; uniform sampler2D powder; uniform float waterFilm;\n' + inTown + s.fragmentShader.replace('#include <color_fragment>', `
      if(inTown(vYard)) discard;
      vec2 a=vec2(.8*vYard.x-.6*vYard.y,.6*vYard.x+.8*vYard.y);
      float broad=texture2D(powder,a*.0067).r+texture2D(powder,a.yx*.019+.3).r-1.114,small=texture2D(powder,a*.11).r-.557;
      diffuseColor.rgb*=.86*vColor.rgb*(1.+.55*broad+.5*small)*(1.-.2*waterFilm);`)
  }
  far.customProgramCacheKey = () => 'country-far-2'

  track = base.clone()
  track.bumpMap = null
  track.onBeforeCompile = base.onBeforeCompile
  track.customProgramCacheKey = base.customProgramCacheKey
  Object.assign(track, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })
  lane = new T.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -14 })
  lane.name = 'Country road, far off'
}

// How the ground is covered at a point: the use, how much of it, the grain.
const cover = { kind: 0, amount: 0, dx: 1, dz: 0, tone: grass, turf: 1, road: 0 }
function read(list, roads, x, z) {
  const q = fieldAt(list, x, z), f = q.f
  cover.kind = 0
  cover.amount = 0
  cover.tone = grass
  cover.turf = 1
  const off = roads.length ? roadOff(roads, x, z) : 1e9
  if (f) {
    const [kind, tone] = covers[f.use]
    // A grass headland is left at every hedge and beside every road.
    const wood = f.use === 'wood', open = f.use === 'common' || f.use === 'meadow' || f.use === 'marsh' || f.use === 'orchard'
    const rim = min(q.off, off + (wood ? 3 : 0), beyond(x, z) * 0.5)
    cover.kind = kind
    cover.amount = kind ? smooth(rim, open ? 0.2 : wood ? 0.4 : 1.6, open ? 3 : wood ? 3.5 : 3.8) : 0
    cover.tone = tone
    cover.dx = f.dx
    cover.dz = f.dz
    cover.turf = kind === 8 || kind === 9 ? 1 : 1 - cover.amount
    if (kind === 6) cover.turf = 1 - 0.55 * cover.amount
    if (kind === 5) cover.turf = 1 - smooth(rim, 0.4, 2.5)
  }
  cover.road = off
  if (off < 1.5) cover.turf *= smooth(off, 0.1, 1.2)
  return cover
}

const tint = new T.Color(), sward = new T.Color(0x7f8a3c)
export function terrain(parent, height = (x, z) => dish(x, z, lie(x, z))) {
  materials()
  const group = rooted(new T.Group())
  group.name = 'Country ground'
  parent.add(group)
  const sheets = new Map(), jobs = []
  const name = (l, i, j) => l + ':' + i + ',' + j
  const sizeOf = (l) => small << l

  const index = (() => {
    const n = grid + 1, out = []
    for (let i = 0; i < grid; i++)
      for (let j = 0; j < grid; j++) {
        const a = i * n + j, b = a + 1, c = a + n, d = c + 1
        // The diagonals alternate, so a slanting edge does not step.
        if ((i + j) & 1) out.push(a, b, c, c, b, d)
        else out.push(a, b, d, a, d, c)
      }
    // A skirt hangs from the rim and hides the crack beside a coarser sheet.
    const rim = []
    for (let j = 0; j < grid; j++) rim.push(j)
    for (let i = 0; i < grid; i++) rim.push(i * n + grid)
    for (let j = grid; j > 0; j--) rim.push(grid * n + j)
    for (let i = grid; i > 0; i--) rim.push(i * n)
    const first = n * n
    for (let k = 0; k < rim.length; k++) {
      const a = rim[k], b = rim[(k + 1) % rim.length], c = first + k, d = first + ((k + 1) % rim.length)
      out.push(a, c, b, b, c, d)
    }
    return { rim, at: new T.BufferAttribute(new Uint16Array(out), 1), count: first + rim.length }
  })()

  function* build(t) {
    const { l, x0, z0, size } = t, n = grid + 1, s = size / grid, fine = l < 2
    const { list } = around(x0, z0, x0 + size, z0 + size, 3)
    const roads = stretches(x0, z0, x0 + size, z0 + size, 6)
    yield
    const w = n + 2, tall = new Float32Array(w * w)
    let low = 1e9, high = -1e9
    for (let i = 0; i < w; i++) {
      for (let j = 0; j < w; j++) {
        const y = height(x0 + (i - 1) * s, z0 + (j - 1) * s)
        tall[i * w + j] = y
        if (y < low) low = y
        if (y > high) high = y
      }
      if (i % 3 === 2) yield
    }
    const count = index.count, pos = new Float32Array(count * 3), nor = new Int8Array(count * 4), col = new Float32Array(count * 3)
    const crop = fine ? new Float32Array(count * 4) : null, turf = l ? null : new Float32Array(n * n)
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const k = i * n + j, m = (i + 1) * w + j + 1, x = x0 + i * s, z = z0 + j * s
        pos[3 * k] = i * s
        pos[3 * k + 1] = tall[m]
        pos[3 * k + 2] = j * s
        const nx = (tall[m - w] - tall[m + w]) / (2 * s), nz = (tall[m - 1] - tall[m + 1]) / (2 * s), q = 127 / hypot(nx, 1, nz)
        nor[4 * k] = nx * q
        nor[4 * k + 1] = q
        nor[4 * k + 2] = nz * q
        const c = read(list, roads, x, z), shore = bankside(x, z)
        // Mud and shingle at the water's edge, and under it.
        const wetness = max(shore.off < 5 ? 1 - smooth(shore.off, 1.2, 4.5) : 0, l < 3 ? muddy(x, z) : 0)
        if (fine) {
          tint.copy(sward)
          if (wetness) tint.lerp(mud, wetness)
          crop[4 * k] = c.dx
          crop[4 * k + 1] = c.dz
          crop[4 * k + 2] = c.amount * (1 - wetness)
          crop[4 * k + 3] = c.kind
          if (turf) turf[k] = c.turf * (1 - wetness)
        } else {
          const own = 1 + 0.16 * swell(x, z, 57, 71)
          tint.setRGB(grass[0], grass[1], grass[2])
          tint.r += (c.tone[0] - grass[0]) * c.amount
          tint.g += (c.tone[1] - grass[1]) * c.amount
          tint.b += (c.tone[2] - grass[2]) * c.amount
          if (c.kind === 0) tint.setRGB(c.tone[0], c.tone[1], c.tone[2])
          if (wetness) tint.lerp(mudFar, wetness)
          tint.multiplyScalar(own)
        }
        col[3 * k] = tint.r
        col[3 * k + 1] = tint.g
        col[3 * k + 2] = tint.b
      }
      if (i % 3 === 2) yield
    }
    index.rim.forEach((a, r) => {
      const k = n * n + r
      for (let q = 0; q < 3; q++) {
        pos[3 * k + q] = pos[3 * a + q]
        col[3 * k + q] = col[3 * a + q]
        nor[4 * k + q] = nor[4 * a + q]
      }
      pos[3 * k + 1] -= 0.4 + s * 0.45
      if (crop) for (let q = 0; q < 4; q++) crop[4 * k + q] = crop[4 * a + q]
    })
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(pos, 3))
    g.setAttribute('normal', new T.BufferAttribute(nor, 4, true))
    g.setAttribute('color', new T.BufferAttribute(col, 3))
    if (fine) {
      g.setAttribute('crop', new T.BufferAttribute(crop, 4))
      g.setAttribute('verge', new T.BufferAttribute(flat.verge, 4))
    }
    g.setIndex(index.at)
    g.boundingBox = new T.Box3(new T.Vector3(0, low - 2, 0), new T.Vector3(size, high + 1, size))
    g.boundingSphere = g.boundingBox.getBoundingSphere(new T.Sphere())
    const mesh = new T.Mesh(g, fine ? near : far)
    mesh.name = 'Field sheet ' + l
    mesh.position.set(x0, 0, z0)
    mesh.receiveShadow = l === 0
    mesh.matrixAutoUpdate = false
    mesh.updateMatrix()
    mesh.updateMatrixWorld(true)
    mesh.visible = false
    group.add(mesh)
    t.mesh = mesh
    t.tall = tall
    t.turf = turf
    t.ready = true
  }
  const flat = { verge: new Float32Array(index.count * 4) }

  // A sheet wholly on the town's own ground is never needed.
  const inside = (x, z, s) => {
    for (const b of [city, bank]) if (x > b.x && x + s < b.X && z > b.z && z + s < b.Z) return true
    return false
  }
  let frame = 0
  function sheet(l, i, j) {
    const k = name(l, i, j)
    let t = sheets.get(k)
    if (!t) {
      const size = sizeOf(l)
      sheets.set(k, (t = { l, i, j, size, x0: i * size, z0: j * size, k, ready: false, mesh: null, empty: inside(i * size, j * size, size) }))
      if (t.empty) t.ready = true
      else jobs.push(t)
    }
    t.seen = frame
    return t
  }
  const gap = (t, p) => hypot(max(0, t.x0 - p.x, p.x - t.x0 - t.size), max(0, t.z0 - p.z, p.z - t.z0 - t.size))
  const showing = new Set()
  // Show the sheets under this one if every part of them is ready.
  // From inside the town (`p.fine` below 1), over roofs and down the ends of
  // lanes, rougher sheets will do.
  const split = (t, p) => t.l > 0 && gap(t, p) < t.size * (t.l < 2 ? 0.9 : 1.05) * (p.fine ?? 1)
  function complete(t, p) {
    if (t.empty || !split(t, p)) return t.ready
    let all = true
    for (const [a, b] of [[0, 0], [0, 1], [1, 0], [1, 1]]) if (!complete(sheet(t.l - 1, t.i * 2 + a, t.j * 2 + b), p)) all = false
    return all || t.ready
  }
  function pick(t, p) {
    if (t.empty) return
    if (split(t, p)) {
      const parts = [[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b]) => sheet(t.l - 1, t.i * 2 + a, t.j * 2 + b))
      if (parts.every((q) => complete(q, p))) {
        for (const q of parts) pick(q, p)
        return
      }
    }
    if (t.ready) showing.add(t)
  }
  let lastX = 1e9, lastZ = 1e9, open = true
  function choose(p) {
    frame++
    lastX = p.x
    lastZ = p.z
    showing.clear()
    const top = levels - 1, size = sizeOf(top)
    for (let i = floor((p.x - reach) / size); i <= floor((p.x + reach) / size); i++)
      for (let j = floor((p.z - reach) / size); j <= floor((p.z + reach) / size); j++) {
        const t = sheet(top, i, j)
        if (gap(t, p) < reach) pick(t, p)
      }
    for (const t of sheets.values()) {
      if (t.mesh) t.mesh.visible = showing.has(t)
      if (frame - t.seen > 40) drop(t)
    }
  }
  function drop(t) {
    t.mesh?.removeFromParent()
    if (t.mesh) t.mesh.geometry.dispose()
    t.gone = true
    sheets.delete(t.k)
  }
  let job = null
  function work(p, until) {
    let built = false
    while (performance.now() < until) {
      if (!job) {
        let best = -1, least = 1e9
        for (let i = jobs.length - 1; i >= 0; i--) {
          const t = jobs[i]
          if (t.gone || t.ready) { jobs.splice(i, 1); if (best > i) best--; continue }
          // The whole country first in the rough, then the nearest in fine.
          const d = gap(t, p) - (t.l === levels - 1 ? 4000 : 0) - t.l * 8
          if (d < least) { least = d; best = i }
        }
        if (best < 0) break
        const [t] = jobs.splice(best, 1)
        job = { t, it: build(t) }
      }
      if (job.it.next().done) {
        if (job.t.gone) { job.t.mesh?.removeFromParent(); job.t.mesh?.geometry.dispose() }
        job = null
        built = true
      }
    }
    if (built || hypot(p.x - lastX, p.z - lastZ) > 7) choose(p)
    return !job && !jobs.length
  }

  // The height of the finest sheet at a point, on the very triangles that
  // are drawn, or null where it is not built.
  function on(x, z) {
    const t = sheets.get(name(0, floor(x / small), floor(z / small)))
    return t?.tall ? t : null
  }
  const s0 = small / grid
  function at(x, z) {
    const t = on(x, z)
    if (!t) return null
    const u = (x - t.x0) / s0, v = (z - t.z0) / s0, i = min(grid - 1, floor(u)), j = min(grid - 1, floor(v)), a = u - i, b = v - j
    const w = grid + 3, k = (i + 1) * w + j + 1, h = t.tall
    const p = h[k], q = h[k + 1], r = h[k + w], s = h[k + w + 1]
    if ((i + j) & 1) return a + b <= 1 ? p + (r - p) * a + (q - p) * b : s + (q - s) * (1 - a) + (r - s) * (1 - b)
    return a > b ? p + (r - p) * a + (s - r) * b : p + (q - p) * b + (s - q) * a
  }
  function turfAt(x, z) {
    const t = on(x, z)
    if (!t) return 0
    const u = (x - t.x0) / s0, v = (z - t.z0) / s0, i = min(grid - 1, floor(u)), j = min(grid - 1, floor(v)), a = u - i, b = v - j
    const n = grid + 1, k = i * n + j, h = t.turf
    return (h[k] * (1 - b) + h[k + 1] * b) * (1 - a) + (h[k + n] * (1 - b) + h[k + n + 1] * b) * a
  }
  warm(group, far)
  return {
    group, at, turfAt, work, choose,
    // All of it at once, for an arrival and for the checks.
    all(p) {
      for (let i = 0; i < 6; i++) {
        choose(p)
        if (work(p, performance.now() + 1e6)) break
      }
      choose(p)
    },
    stats: () => ({ sheets: sheets.size, shown: showing.size, waiting: jobs.length + (job ? 1 : 0) }),
    dispose() {
      for (const t of [...sheets.values()]) drop(t)
      jobs.length = 0
      job = null
      group.removeFromParent()
    },
  }
}
const mud = new T.Color(0x86765c), mudFar = new T.Color().setRGB(0.16, 0.125, 0.085)

// The roads: earth and gravel with two ruts, laid on the ground a square at
// a time. Far off they are a plain ribbon.
const lot = 192
export function highways(parent, height) {
  materials()
  const group = rooted(new T.Group())
  group.name = 'Country roads'
  parent.add(group)
  const live = new Map()
  function* lay(q) {
    const { x0, z0 } = q
    const list = stretches(x0, z0, x0 + lot, z0 + lot, 0).filter((s) => {
      const x = s.x + s.dx / 2, z = s.z + s.dz / 2
      return x >= x0 && x < x0 + lot && z >= z0 && z < z0 + lot
    })
    q.empty = !list.length
    if (q.empty) return
    yield
    const others = stretches(x0, z0, x0 + lot, z0 + lot, 12)
    const pos = [], uv = [], col = [], verge = [], ix = [], shade = new T.Color()
    const fp = [], fc = [], fi = []
    const shoulder = 0.55
    for (const s of list) {
      const { road, i } = s, p = road.points, half = s.half + 0.45, L = Math.sqrt(s.l2)
      // Square to the bend at either end, so that lengths meet without a gap.
      const dir = (k) => {
        const a = p[max(0, k - 1)], b = p[min(p.length - 1, k + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1
        return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
      }
      const d0 = dir(i - 1), d1 = dir(i), n = ceil(L / 2.6), across = [-half, shoulder - half, 0, half - shoulder, half]
      shade.set(road.path ? 0x93835f : road.width > 4.2 ? 0x8f7d64 : 0x9a876c)
      const cut = others.filter((o) => o.road !== road)
      for (let j = 0; j <= n; j++) {
        const t = j / n, x = s.x + s.dx * t, z = s.z + s.dz * t
        let ux = d0[0] + (d1[0] - d0[0]) * t, uz = d0[1] + (d1[1] - d0[1]) * t
        const l = hypot(ux, uz) || 1
        ux /= l
        uz /= l
        const first = pos.length / 3
        for (const off of across) {
          const X = x - uz * off, Z = z + ux * off, rim = half - abs(off), k = min(1, rim / shoulder)
          const other = cut.length ? -roadOff(cut, X, Z) : -9
          const lift = road.path ? 0.03 : road.width > 4.2 ? 0.05 : 0.042
          pos.push(X, height(X, Z) + lift - 0.15 * (1 - k) ** 2, Z)
          uv.push(X / 2.4, Z / 2.4)
          col.push(shade.r, shade.g, shade.b)
          verge.push(off, half, max(rim, other + 0.45), 1 - min(1, max(0, (other + 0.9) / 0.9)))
        }
        if (j) for (let m = 0; m < 4; m++) ix.push(first - 5 + m, first - 4 + m, first + m, first + m, first - 4 + m, first + m + 1)
      }
      // The same road from far off.
      if (!road.path) {
        const m = max(1, Math.round(L / 11))
        for (let j = 0; j <= m; j++) {
          const t = j / m, x = s.x + s.dx * t, z = s.z + s.dz * t, u = d0[0] + (d1[0] - d0[0]) * t, v = d0[1] + (d1[1] - d0[1]) * t, k = fp.length / 3
          for (const o of [-1, 1]) {
            const X = x - v * o * s.half * 1.05, Z = z + u * o * s.half * 1.05
            fp.push(X, height(X, Z) + 0.12, Z)
            fc.push(0.27, 0.205, 0.135)
          }
          if (j) fi.push(k - 2, k - 1, k, k, k - 1, k + 1)
        }
      }
      yield
    }
    const make = (p, i, extra, material, name) => {
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
      for (const [k, v, n] of extra) g.setAttribute(k, new T.Float32BufferAttribute(v, n))
      g.setIndex(i)
      g.computeVertexNormals()
      g.computeBoundingSphere()
      const mesh = new T.Mesh(g, material)
      mesh.name = name
      mesh.receiveShadow = material === track
      mesh.matrixAutoUpdate = false
      mesh.visible = false
      group.add(mesh)
      return mesh
    }
    q.near = make(pos, ix, [['uv', uv, 2], ['color', col, 3], ['verge', verge, 4]], track, 'Country road')
    if (fi.length) q.far = make(fp, fi, [['color', fc, 3]], lane, 'Country road, far off')
  }
  let job = null
  function* wanted(p) {
    for (let i = floor((p.x - 780) / lot); i <= floor((p.x + 780) / lot); i++)
      for (let j = floor((p.z - 780) / lot); j <= floor((p.z + 780) / lot); j++) yield [i, j]
  }
  const gap = (q, p) => hypot(max(0, q.x0 - p.x, p.x - q.x0 - lot), max(0, q.z0 - p.z, p.z - q.z0 - lot))
  function drop(k, q) {
    for (const m of [q.near, q.far]) if (m) { m.removeFromParent(); m.geometry.dispose() }
    live.delete(k)
  }
  function work(p, until) {
    if (!job) {
      let best = null, least = 1e9
      for (const [i, j] of wanted(p)) {
        const k = i + ',' + j
        if (live.has(k)) continue
        const q = { x0: i * lot, z0: j * lot, k }, d = gap(q, p)
        if (d < 780 && d < least) { least = d; best = q }
      }
      if (best) {
        live.set(best.k, best)
        job = { q: best, it: lay(best) }
      }
    }
    while (job && performance.now() < until) if (job.it.next().done) { job.q.ready = true; job = null }
    for (const [k, q] of live) {
      const d = gap(q, p)
      if (d > 860 && job?.q !== q) drop(k, q)
      else {
        if (q.near) q.near.visible = d < 150
        if (q.far) q.far.visible = d >= 150
      }
    }
    return !job
  }
  return {
    group, work,
    all(p) { for (let i = 0; i < 200; i++) { const n = live.size; work(p, performance.now() + 1e6); if (live.size === n) break } },
    dispose() { for (const [k, q] of live) drop(k, q); job = null; group.removeFromParent() },
  }
}
