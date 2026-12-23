// What stands in the grass near Will: tussocks, thistles, docks and rushes in
// the pastures, stalks in the stubble, bracken in the woods, and nettles,
// brambles and dead umbels along the foot of every hedge. They are cards cut
// from the sheet the streets' weeds are painted on (src/london/
// undergrowth-atlas.js), all in one draw, and sink into the ground where
// they would be too small to see.
import * as T from 'three'
import { prepareAtlas, tileUV, tiles, sizes } from '../london/undergrowth-atlas.js'
import { dull } from '../london/weed-tints.js'
import { breeze, gustGLSL, wakeGLSL, wakeUniforms } from '../world/air.js'
import { clearGLSL, clearUniforms } from '../world/clear.js'
import { around, fieldAt } from './fields.js'
import { growth } from './growth.js'
import { stretches, roadOff } from './places.js'
import { stopped } from './solids.js'
import { beyond, bankside, lie, swell, toss } from './lie.js'

const { floor, hypot, sin, cos, PI, min, max, abs } = Math
const side = 32, reach = 66, fade = 46, gone = 62, step = 1.55

// How thick each kind of ground grows, and with what.
const beds = {
  pasture: [0.42, ['tussock', 'fieldgrass', 'fieldgrass', 'tussock', 'thistle', 'dock', 'clover', 'plantain', 'deadgrass']],
  meadow: [0.34, ['fieldgrass', 'fieldgrass', 'clover', 'dandelion', 'fieldgrass', 'plantain']],
  green: [0.2, ['fieldgrass', 'plantain', 'clover', 'dandelion', 'dock']],
  orchard: [0.42, ['fieldgrass', 'fieldgrass', 'tussock', 'leaves', 'dock', 'yellowleaves']],
  common: [0.85, ['tussock', 'bracken', 'bracken', 'tussock', 'bramble', 'deadgrass', 'bracken', 'thistle', 'ragwort']],
  marsh: [0.9, ['rush', 'sedge', 'rush', 'tussock', 'sedge', 'rush', 'reed', 'dock']],
  fallow: [0.6, ['weeds', 'ragwort', 'deadgrass', 'weeds', 'thistle', 'mallow', 'dock', 'fieldgrass']],
  stubble: [0.9, ['deadgrass', 'deadgrass', 'deadgrass', 'weeds', 'deadgrass', 'deadgrass']],
  wood: [0.75, ['bracken', 'yellowleaves', 'bracken', 'bramble', 'leaves', 'ivy', 'leaves', 'fungi', 'bracken']],
  winter: [0.05, ['weeds', 'fieldgrass']],
  plough: [0.04, ['weeds', 'deadgrass']],
  garden: [0.16, ['weeds', 'weeds', 'nettle', 'clover']],
  hops: [0.2, ['weeds', 'fieldgrass']],
}
const bottoms = ['nettle', 'bramble', 'deadgrass', 'umbel', 'dock', 'tangle', 'nettle', 'fieldgrass', 'burdock', 'bramble', 'deadgrass', 'tussock']
const verges = ['fieldgrass', 'plantain', 'tussock', 'dock', 'deadgrass', 'fieldgrass', 'thistle', 'mallow']
const flat = new Set(['leaves', 'yellowleaves', 'clover'])
const scaleOf = { deadgrass: 0.82, bracken: 1.15, tussock: 1.1, bramble: 1.2, reed: 0.9 }
const white = [1, 1, 1]
const uv = Object.fromEntries(Object.entries(tiles).map(([k, i]) => [k, tileUV(i)]))

function material(map, clock) {
  const m = new T.MeshLambertMaterial({ map, alphaTest: 0.42, side: T.DoubleSide })
  m.name = 'Weeds'
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uGrowth: clock, breeze }, wakeUniforms, clearUniforms)
    s.vertexShader = gustGLSL + wakeGLSL + 'uniform float uGrowth; attribute vec4 seat,cut,form,dye; varying vec3 vTone;\n' + s.vertexShader
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=mix(cut.xy,cut.zw,uv);')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);')
      .replace('#include <begin_vertex>', `
        float away=distance(seat.xz,cameraPosition.xz), keep=1.-smoothstep(${fade}.,${gone}.,away+form.w*14.-7.);
        float ca=cos(seat.w),sa=sin(seat.w);
        // Leaves on the ground lie on it. The rest stand crosswise.
        vec3 a=form.z>.5?vec3(position.x*form.x,.02+.03*form.w,(uv.y-.5)*form.y*(position.z==0.?1.:0.)):vec3(position.x*form.x,uv.y*form.y,position.z*form.x);
        vec3 transformed=seat.xyz+vec3(a.x*ca+a.z*sa,a.y,-a.x*sa+a.z*ca)*vec3(1.,keep,1.);
        if(form.z<.5&&keep>0.&&uv.y>.5){
          float gust=streetGust(uGrowth-.3,seat.xz), ripple=sin(uGrowth*1.7-dot(seat.xz,vec2(.73,.61)));
          vec2 push=draught(seat.xyz+vec3(0.,1.,0.));
          vec2 lean=(downwind*(.7*gust+(.2+.3*gust)*ripple)+1.6*push)*form.y*.16;
          transformed+=vec3(lean.x,-.25*dot(lean,lean),lean.y);
        }
        vTone=dye.rgb*(.74+.3*form.w);`)
    s.fragmentShader = 'varying vec3 vTone;\n' + s.fragmentShader
      .replace('#include <lights_lambert_pars_fragment>', '#include <lights_lambert_pars_fragment>\n' + clearGLSL)
      .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;')
      .replace('#include <map_fragment>', `
        vec4 paint=texture2D(map,vMapUv);
        vec2 texel=vMapUv*2048.;
        float level=max(0.,.5*log2(max(dot(dFdx(texel),dFdx(texel)),dot(dFdy(texel),dFdy(texel)))));
        paint.a=min(1.,paint.a*(1.+.2*min(level,3.)));
        diffuseColor*=paint; diffuseColor.rgb*=vTone;
        keepClear(fract(dot(paint.rgb,vec3(41.7,63.1,27.9))));`)
  }
  m.customProgramCacheKey = () => 'country-weeds-2'
  return m
}

export function* weeds(scene, height) {
  const clock = { value: 0 }, skin = material(yield* prepareAtlas(), clock)
  const card = new T.InstancedBufferGeometry(), pos = [], uvs = [], ix = []
  for (const q of [0, 1]) {
    for (const [u, v] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) { pos.push(q ? 0 : u, 0, q ? u : 0); uvs.push(u + 0.5, v) }
    ix.push(...[0, 1, 2, 0, 2, 3].map((k) => k + q * 4))
  }
  card.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  card.setAttribute('normal', new T.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3))
  card.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  card.setIndex(ix)
  const room = 9000, lists = ['seat', 'cut', 'form', 'dye'].map((name) => {
    const a = new T.InstancedBufferAttribute(new Float32Array(room * 4), 4)
    a.setUsage(T.DynamicDrawUsage)
    card.setAttribute(name, a)
    return a
  })
  card.instanceCount = 0
  const mesh = new T.Mesh(card, skin)
  mesh.name = 'Country weeds'
  mesh.frustumCulled = false
  mesh.matrixAutoUpdate = false
  mesh.receiveShadow = true
  scene.add(mesh)

  const plots = new Map()
  let stale = true, cx = 1e9, cz = 1e9
  function sow(i, j) {
    const x0 = i * side, z0 = j * side, seat = [], cut = [], form = [], dye = []
    const put = (name, x, z, k, grown = 1) => {
      if (beyond(x, z) < 1.5 || bankside(x, z).off < 0.8 || stopped(x, z, 0.05, 1.3)) return
      const s = sizes[name], q = (0.72 + 0.6 * k) * (scaleOf[name] || 1) * grown * 0.01
      seat.push(x, height(x, z) - 0.03, z, k * 40)
      cut.push(...uv[name])
      dye.push(...(dull[name] || white), 1)
      form.push(s[0] * q, s[1] * q, flat.has(name) ? 1 : 0, (k * 7.31) % 1)
    }
    const { list } = around(x0, z0, x0 + side, z0 + side, 4), roads = stretches(x0, z0, x0 + side, z0 + side, 8)
    for (let u = floor(x0 / step); u * step < x0 + side; u++) for (let v = floor(z0 / step); v * step < z0 + side; v++) {
      const h = toss(u, v, 701), x = (u + toss(u, v, 702)) * step, z = (v + toss(u, v, 703)) * step
      if (x < x0 || x >= x0 + side || z < z0 || z >= z0 + side) continue
      const { f, off } = fieldAt(list, x, z), [thick, sorts] = beds[f?.use] || beds.pasture, road = roads.length ? roadOff(roads, x, z) : 9
      if (road < 0.12) continue
      const k = toss(u, v, 704), sort = toss(u, v, 705)
      if (road < 1.7) { if (h < 0.62) put(verges[floor(sort * verges.length)], x, z, k); continue }
      // Weeds come in patches.
      const patch = 0.55 + 0.75 * swell(x, z, 21, 71), wet = lie(x, z) < -10.6 && f?.use !== 'marsh' && sort > 0.55
      if (h * step * step * 0.42 > thick * patch * (off < 2.6 ? 1.5 : 1)) continue
      put(wet ? 'rush' : sorts[floor(sort * sorts.length)], x, z, k)
    }
    // The hedge bottoms, both sides, taller than the grass.
    const g = growth(x0, z0, x0 + side, z0 + side)
    for (const q of [...g.hedges, ...g.fences]) {
      const rail = q.h === undefined, s = sin(q.turn), c = cos(q.turn)
      for (let n = 0; n < (rail ? 3 : 7); n++) {
        const h = toss(floor(q.x * 9) + n, floor(q.z * 9), 711), k = toss(floor(q.x * 9), floor(q.z * 9) + n, 712), way = n & 1 ? 1 : -1
        const along = (h - 0.5) * 3.2, out = way * (rail ? 0.2 + 0.4 * k : 0.55 + 0.55 * k)
        put(bottoms[floor(((h * 5.7) % 1) * bottoms.length)], q.x + s * along + c * out, q.z + c * along - s * out, k, 1.08)
      }
    }
    return { seat, cut, form, dye, n: seat.length / 4 }
  }
  function work(p, until) {
    let whole = true
    for (let r = 0; r <= 2 && whole; r++)
      for (let i = -r; i <= r && whole; i++) for (let j = -r; j <= r; j++) {
        if (max(abs(i), abs(j)) !== r) continue
        const u = floor(p.x / side) + i, v = floor(p.z / side) + j, key = u * 65536 + v
        if (plots.has(key) || beyond((u + 0.5) * side, (v + 0.5) * side) < -side) continue
        if (performance.now() > until) { whole = false; break }
        plots.set(key, { x: u * side, z: v * side, ...sow(u, v) })
        stale = true
      }
    if (stale || hypot(p.x - cx, p.z - cz) > 12) {
      cx = p.x
      cz = p.z
      stale = false
      let n = 0
      for (const [key, q] of plots) {
        const d = hypot(max(q.x - p.x, 0, p.x - q.x - side), max(q.z - p.z, 0, p.z - q.z - side))
        if (d > 130) { plots.delete(key); continue }
        if (d > reach || n + q.n > room) continue
        lists[0].array.set(q.seat, n * 4)
        lists[1].array.set(q.cut, n * 4)
        lists[2].array.set(q.form, n * 4)
        lists[3].array.set(q.dye, n * 4)
        n += q.n
      }
      for (const a of lists) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true }
      card.instanceCount = n
      mesh.userData.some = n > 0
    }
    return whole
  }
  return { mesh, work, tick: (t) => (clock.value = t), all: (p) => work(p, Infinity), stats: () => card.instanceCount }
}
