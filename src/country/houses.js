// The villages' houses, churches, barns and mills, built by the same hands as
// the town's; and what is seen of any of them, and of London itself, from
// farther off than those are built.
import * as T from 'three'
import { frontages } from '../places/fronts.js'
import { Frame, stocks } from '../places/craft.js'
import { design } from '../places/building.js'
import { landmark } from '../london/landmarks.js'
import { shed } from '../london/grounds/kit.js'
import { postMill, sails } from '../london/grounds/fields.js'
import { castAsOne } from '../world/chunks.js'
import { rng } from '../motion.js'
import { mark, unmark } from '../things/labels.js'
import { quarter } from '../london/plots.js'
import { fall } from '../south/plan.js'
import { frame } from '../world/thames.js'
import { placesNear } from './places.js'
import { village } from './villages.js'

const { hypot, max, min, sin, cos, PI, floor } = Math

// How near a village is before its houses are built, and how far off the
// plain shapes take over from them.
const horizon = 250, near = 420, away = 520, seen = 2300, broad = 1400

const things = {
  church: { kind: 'Village', name: 'A parish church', also: '', note: 'Flint and rag, with a squat tower. Everyone in the parish was bound by law to come on Sundays.' },
  pond: { kind: 'Village', name: 'A horse pond', also: '', note: 'Carts were driven through it to swell the wheels, and beasts were watered on the way to market.' },
  well: { kind: 'Village', name: 'The well', also: '', note: 'Water for the houses round the green, wound up by hand.' },
  barn: { kind: 'Village', name: 'A barn', also: '', note: 'Boarded walls and a threshing floor between great doors. In October the year’s corn lay inside, waiting for the flail.' },
  mill: { kind: 'Village', name: 'A post mill', also: '', note: 'The whole body turns on one great post to bring the sails to the wind.' },
}

// The green mantle of a pond that nothing stirs: a skin of leaves an eighth of
// an inch across, thick to leeward and parted where a duck has been.
let weed = null
function duckweed() {
  if (weed) return weed
  weed = new T.MeshLambertMaterial({ color: 0xffffff })
  weed.name = 'Duckweed'
  weed.onBeforeCompile = (s) => {
    s.uniforms.powder = { value: stocks().noise }
    s.vertexShader = 'varying vec2 vPond,vOver;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPond=(modelMatrix*vec4(position,1.)).xz; vOver=uv*2.-1.;').replace('#include <uv_pars_vertex>', '#include <uv_pars_vertex>')
    s.fragmentShader = 'uniform sampler2D powder; varying vec2 vPond,vOver;\n' + s.fragmentShader.replace('#include <color_fragment>', `
      float edge=length(vOver);
      vec3 broad=texture2D(powder,vPond*.055).rgb,fine=texture2D(powder,mat2(.8,.6,-.6,.8)*vPond*.37+.3).rgb,grain=.5*(texture2D(powder,mat2(.28,.96,-.96,.28)*vPond*2.3).rgb+texture2D(powder,vPond*3.7).rgb);
      float thick=(broad.r-.557)*3.6+(fine.g-.557)*2.4+.58+.34*vOver.x+.12*edge;
      // Single leaves at the edge of a raft of them.
      float here=smoothstep(.3,.36,thick+.5*(grain.r-.5));
      if(edge>.9||here<.5) discard;
      vec3 leaf=mix(vec3(.034,.058,.012),vec3(.072,.1,.022),smoothstep(.36,.62,grain.g*.8+fine.b*.2));
      leaf=mix(leaf,vec3(.085,.076,.028),smoothstep(.6,.75,broad.b)*.45);
      diffuseColor.rgb=leaf*(.3+.62*smoothstep(.3,.7,grain.b))*mix(.55,1.1,smoothstep(.44,.66,.6*broad.g+.4*fine.r));`)
  }
  weed.defines = { USE_UV: '' }
  weed.customProgramCacheKey = () => 'duckweed-5'
  return weed
}
// One plain house: four walls, two slopes and two gables, set out by the
// numbers each copy carries.
function shapes() {
  const pos = [], nor = [], part = [], ix = []
  const quad = (list, n, k) => {
    const i = pos.length / 3
    for (const p of list) { pos.push(...p); nor.push(...n); part.push(k) }
    ix.push(i, i + 1, i + 2)
    if (list.length > 3) ix.push(i, i + 2, i + 3)
  }
  // y: 0 the ground, 1 the eaves, 2 the ridge. The ridge runs along x.
  quad([[-1, 0, 1], [1, 0, 1], [1, 1, 1], [-1, 1, 1]], [0, 0, 1], 0)
  quad([[1, 0, -1], [-1, 0, -1], [-1, 1, -1], [1, 1, -1]], [0, 0, -1], 0)
  quad([[1, 0, 1], [1, 0, -1], [1, 1, -1], [1, 1, 1]], [1, 0, 0], 0)
  quad([[-1, 0, -1], [-1, 0, 1], [-1, 1, 1], [-1, 1, -1]], [-1, 0, 0], 0)
  quad([[1, 1, 1], [1, 1, -1], [1, 2, 0]], [1, 0, 0], 0)
  quad([[-1, 1, -1], [-1, 1, 1], [-1, 2, 0]], [-1, 0, 0], 0)
  quad([[-1, 1, 1], [1, 1, 1], [1, 2, 0], [-1, 2, 0]], [0, 1, 1], 1)
  quad([[1, 1, -1], [-1, 1, -1], [-1, 2, 0], [1, 2, 0]], [0, 1, -1], 1)
  return { pos, nor, part, ix }
}
function plainMaterial() {
  const m = new T.MeshLambertMaterial({ side: T.DoubleSide })
  m.name = 'Houses far off'
  m.onBeforeCompile = (s) => {
    s.uniforms.powder = { value: stocks().noise }
    s.vertexShader = 'attribute float part; attribute vec4 seat,shape; attribute vec3 wallHue,roofHue; attribute float turnsAt; varying vec3 vHue,vOn; varying float vPast,vPart;\n' + s.vertexShader
      .replace('#include <beginnormal_vertex>', `
        float ca=cos(seat.w),sa=sin(seat.w);
        vec3 n=normal; if(part>.5) n=normalize(vec3(0.,shape.y,normal.z*shape.w));
        vec3 objectNormal=vec3(n.x*ca+n.z*sa,n.y,-n.x*sa+n.z*ca);`)
      .replace('#include <begin_vertex>', `
        float eave=1.+(part>.5?.05:0.);
        vec3 at=vec3(position.x*shape.x*eave,position.y<.5?-1.8:position.y<1.5?shape.z:shape.z+shape.w,position.z*shape.y*(position.y<1.5?eave:1.));
        vec3 transformed=seat.xyz+vec3(at.x*ca+at.z*sa,at.y,-at.x*sa+at.z*ca);
        vHue=part>.5?roofHue:wallHue; vPart=part; vOn=vec3(abs(normal.x)>.5?at.z:at.x,at.y,seat.x+seat.z);
        vPast=distance(cameraPosition,seat.xyz)-turnsAt;`)
    s.fragmentShader = 'uniform sampler2D powder; varying vec3 vHue,vOn; varying float vPast,vPart;\n' + s.fragmentShader
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(vPast+9.*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<9.) discard;')
      .replace('#include <color_fragment>', `
        vec3 tone=vHue*(.86+.5*(texture2D(powder,vOn.xy*.05+vOn.z*.137).r));
        if(vPart<.5){
          // Posts, rails and dark lights, as much as shows from there.
          float fine=1.-smoothstep(.25,1.1,fwidth(vOn.x)+fwidth(vOn.y));
          vec2 bay=vec2(fract(vOn.x/1.45+vOn.z*.31),fract(vOn.y/2.7));
          float post=max(1.-smoothstep(.07,.13,abs(bay.x-.5)*2.*.72),1.-smoothstep(.03,.07,bay.y));
          float light=step(.2,abs(bay.x-.5))*step(.38,bay.y)*step(bay.y,.74)*step(.55,fract(floor(vOn.x/1.45+vOn.z*.31)*.37+floor(vOn.y/2.7)*.61+vOn.z*.17));
          tone=mix(tone*.87,mix(mix(tone,vec3(.05,.045,.045),light*.8),vec3(.07,.05,.04),post*.62),fine);
        }
        diffuseColor.rgb=tone;`)
  }
  m.customProgramCacheKey = () => 'country-houses-1'
  return m
}

const wallTone = new T.Color(), roofTone = new T.Color(), tiles = [0x9a5138, 0xa65f42, 0x8a4a36, 0x7d4c3c], straws = [0xa98f5e, 0x97845c, 0xb39a68], limes = [0xe9e0cb, 0xddd0b4, 0xd8c4a0, 0xe6dcc8, 0xcdb58e]
export function houses(scene, height) {
  const group = new T.Group()
  group.name = 'Country houses'
  scene.add(group)
  const material = plainMaterial(), plain = shapes(), live = new Map()
  const far = []
  let farAt = null, town = []

  function* furnish(v, root, marks) {
    const note = (...q) => marks.push(mark({ root }, ...q))
    const b = new Frame(root), S = { b, y: (x, z) => height(x, z) }
    for (const q of v.sheds) {
      shed(S, q.x, q.z, q.a, q.w, q.d, q.h, { roof: q.thatch ? 'straw' : 'tiles', wall: 0x8b7a62 })
      note(q.x, height(q.x, q.z) + 2, q.z, 3.4, things.barn, 2)
      yield
    }
    if (v.well) {
      const { x, z, turn } = v.well, y = height(x, z)
      note(x, y + 0.8, z, 0.9, things.well)
      b.local(x, y, z, turn, () => {
        b.cyl(0, 0.4, 0, 0.66, 0.7, 0.86, 0xa59a86, 12, null, 'stone')
        b.cyl(0, 0.82, 0, 0.5, 0.5, 0.03, 0x1e2320, 12)
        for (const s of [-1, 1]) b.box(s * 0.74, 0.95, 0, 0.11, 1.9, 0.11, 0x6d6251, null, 'wood')
        b.cyl(0, 1.7, 0, 0.07, 0.07, 1.4, 0x75695a, 7, [0, 0, PI / 2], 'wood')
        b.cyl(0.1, 0.95, 0, 0.15, 0.12, 0.26, 0x6e5640, 8, null, 'wood')
        for (const s of [-1, 1]) b.face([-0.95, 1.95, s * 0.62], [0.95, 1.95, s * 0.62], [0.95, 2.4, 0], [-0.95, 2.4, 0], 0x8a7a5c, 'straw', [1, 0.4])
      })
    }
    if (v.pond) {
      // Water in the hollow that ground.js has left for it.
      const { x, z, r } = v.pond, n = 26, low = (v.pond.y ?? height(x, z) + 0.5), far = r * 1.2
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 2 * PI, c = ((i + 1) / n) * 2 * PI, p = [x + cos(a) * far, low, z + sin(a) * far]
        b.face([x, low, z], [x + cos(c) * far, low, z + sin(c) * far], p, p, 0x2f3a33, 'glaze', [1, 1])
      }
      const green = new T.Mesh(new T.PlaneGeometry(r * 2.5, r * 2.5).rotateX(-PI / 2), duckweed())
      green.position.set(x, low + 0.012, z)
      green.receiveShadow = true
      green.name = 'Duckweed'
      root.add(green)
      note(x, low, z, r * 0.8, things.pond)
      Object.assign(marks.at(-1), { look: 'pond', reach: r + 1.9 })
    }
    if (v.mill) {
      const { x, z, turn } = v.mill, y = height(x, z)
      b.local(x, y, z, turn, () => postMill(b))
      note(x, y + 5, z, 3, things.mill, 3)
    }
    b.complete()
    castAsOne(root)
    yield
    if (v.mill) {
      const g = new T.Group(), f = new Frame(g), { x, z, turn } = v.mill
      sails(f, rng(floor(x)))
      f.complete()
      g.position.set(x + sin(turn) * 2.85, height(x, z) + 6.4, z + cos(turn) * 2.85)
      g.rotation.order = 'YXZ'
      g.rotation.y = turn
      root.add(g)
      v.turning = g
    }
  }
  function* raise(t) {
    const { v } = t, root = (t.root = new T.Group())
    root.name = v.place.name
    root.userData.outdoors = true
    const rows = (t.rows = frontages(root, 'village', horizon))
    for (const l of v.lots) {
      const s = sin(l.a), c = cos(l.a), y = height(l.x, l.z)
      let low = y
      for (const [u, w] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) low = min(low, height(l.x + (c * u * l.width) / 2 - s * w * l.depth, l.z - (s * u * l.width) / 2 - c * w * l.depth))
      rows.plot({ x: l.x, y, z: l.z, a: l.a, footing: max(0.25, y - low + 0.25), design: { seed: l.seed, width: l.width, depth: l.depth, levels: l.levels, district: 'village', shopFront: false } })
    }
    yield
    yield* furnish(v, root, (t.marks = []))
    if (v.church) {
      const q = v.church, g = landmark('church:' + ['george', 'magdalen', 'olaveS', 'olave', 'allhallows', 'botolph'][q.seed % 6], q.w, q.d, q.seed)
      g.position.set(q.x, height(q.x, q.z) - 0.1, q.z)
      g.rotation.y = q.turn
      g.name = 'The church of ' + v.place.name
      root.add(g)
      t.marks.push(mark({ root }, q.x, height(q.x, q.z) + 6, q.z, 7, things.church, 5))
    }
    group.add(root)
    t.ready = true
  }
  function drop(t) {
    t.rows?.sleep()
    for (const m of t.marks || []) unmark(m)
    const shared = new Set([...Object.values(stocks()), weed])
    t.root?.traverse((o) => {
      o.geometry?.dispose()
      for (const m of [].concat(o.material || [])) if (!shared.has(m)) m.dispose()
    })
    t.root?.removeFromParent()
    t.v.turning = null
    live.delete(t.v.place.id)
  }

  // The plain shapes.
  const list = () => ({ seat: [], shape: [], wall: [], roof: [], turns: [] })
  const add = (o, x, y, z, turn, a, b, high, rise, wall, roof, turns) => {
    o.seat.push(x, y, z, turn)
    o.shape.push(a, b, high, rise)
    o.wall.push(wall.r, wall.g, wall.b)
    o.roof.push(roof.r, roof.g, roof.b)
    o.turns.push(turns)
  }
  function house(o, x, y, z, a, width, depth, levels, seed, district, turns) {
    const d = design({ seed, width, depth, levels, district, shopFront: false })
    const top = d.per.at(-1), high = top.y + top.h
    wallTone.setHex(limes[seed % limes.length])
    roofTone.setHex(d.thatch ? straws[seed % 3] : tiles[(seed >> 3) % 4])
    const cx = x - (sin(a) * depth) / 2, cz = z - (cos(a) * depth) / 2, gable = d.frontGable
    add(o, cx, y, cz, gable ? a + PI / 2 : a, (gable ? depth : width) / 2, (gable ? width : depth) / 2, high, d.ridge - high, wallTone, roofTone, turns)
  }
  function steeple(o, x, y, z, turn, w, d, seed, turns) {
    wallTone.setHex(seed % 3 ? 0xa79f8c : 0x8d8a80)
    roofTone.setHex(0x777b80)
    const s = sin(turn), c = cos(turn)
    add(o, x - s * d * 0.09, y, z - c * d * 0.09, turn + PI / 2, d * 0.37, w * 0.38, 6.5, 2.6, wallTone, roofTone, turns)
    add(o, x + s * d * 0.38, y, z + c * d * 0.38, turn, w * 0.21, w * 0.21, 15.5, 0.5, wallTone, roofTone, turns)
  }
  // London, once: its houses and churches as they stand in the survey, and
  // the crowded middle from its own plan.
  function* skyline(heart) {
    const o = list()
    for (const id of ['city', 'bank']) {
      const q = quarter(id), ground = (x) => (id === 'bank' ? frame.y : fall(x))
      let n = 0
      for (const p of q.plots) {
        const y = ground(p.x)
        house(o, p.x + (sin(p.angle) * p.depth) / 2, y, p.z + (cos(p.angle) * p.depth) / 2, p.angle, p.width * 0.97, p.depth * 0.97, p.back ? p.levels : max(2, p.levels), p.seed, id === 'bank' ? 'bank' : 'city', 164)
        if (++n % 120 === 0) yield
      }
      for (const p of q.buildings) if (p.kind.startsWith('church')) steeple(o, p.x, ground(p.x), p.z, p.angle, p.width, p.depth, floor(p.x), 176)
      else if (!/gate|tower|cross/.test(p.kind)) {
        wallTone.setHex(0xb9ae98)
        roofTone.setHex(0x8d5641)
        const long = p.width > p.depth
        add(o, p.x, ground(p.x), p.z, p.angle + (long ? 0 : PI / 2), max(p.width, p.depth) * 0.48, min(p.width, p.depth) * 0.42, 7, 4, wallTone, roofTone, 176)
      }
    }
    for (const [x, z, w, d, levels] of heart || []) house(o, x + (x < 0 ? d / 2 : -d / 2), 0, z, x < 0 ? PI / 2 : -PI / 2, w, d, levels || 3, floor(abs(x * 31 + z * 17)) + 5, 'city', 150)
    town = o
    farAt = null
  }
  const abs = Math.abs
  function outline(p) {
    farAt = { x: p.x, z: p.z }
    const o = list()
    for (const k in o) if (town[k]) for (const n of town[k]) o[k].push(n)
    for (const q of placesNear(p.x, p.z, seen)) {
      const v = village(q)
      if (!v) continue
      for (const l of v.lots) house(o, l.x, height(l.x, l.z), l.z, l.a, l.width, l.depth, l.levels, l.seed, 'village', horizon - 18)
      if (v.church) steeple(o, v.church.x, height(v.church.x, v.church.z), v.church.z, v.church.turn, 12, 25, v.church.seed, near - 40)
      for (const s of v.sheds) {
        wallTone.setHex(0x8b7a62)
        roofTone.setHex(s.thatch ? straws[0] : tiles[1])
        add(o, s.x, height(s.x, s.z), s.z, s.a, s.w / 2, s.d / 2, s.h, 2.7, wallTone, roofTone, near - 40)
      }
      if (v.mill) {
        wallTone.setHex(0x7b6d5c)
        roofTone.setHex(0x574b3f)
        add(o, v.mill.x, height(v.mill.x, v.mill.z) + 3.4, v.mill.z, v.mill.turn + PI / 2, 2.2, 1.6, 3.6, 1.6, wallTone, roofTone, near - 40)
      }
    }
    for (const m of far.splice(0)) { m.removeFromParent(); m.geometry.dispose() }
    // A few great squares, so that those out of the picture are left out.
    const squares = new Map()
    for (let i = 0; i < o.turns.length; i++) {
      const k = floor(o.seat[i * 4] / broad) + ',' + floor(o.seat[i * 4 + 2] / broad)
      if (!squares.has(k)) squares.set(k, [])
      squares.get(k).push(i)
    }
    for (const list of squares.values()) far.push(sheet(o, list))
    group.add(...far)
  }
  function sheet(o, list) {
    const g = new T.InstancedBufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(plain.pos, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(plain.nor, 3))
    g.setAttribute('part', new T.Float32BufferAttribute(plain.part, 1))
    g.setIndex(plain.ix)
    for (const [name, items, n] of [['seat', o.seat, 4], ['shape', o.shape, 4], ['wallHue', o.wall, 3], ['roofHue', o.roof, 3], ['turnsAt', o.turns, 1]]) {
      const own = new Float32Array(list.length * n)
      list.forEach((k, i) => { for (let j = 0; j < n; j++) own[i * n + j] = items[k * n + j] })
      g.setAttribute(name, new T.InstancedBufferAttribute(own, n))
    }
    g.instanceCount = list.length
    const box = (g.boundingBox = new T.Box3()), at = new T.Vector3()
    for (const k of list) {
      const wide = o.shape[k * 4] + o.shape[k * 4 + 1] + 1
      box.expandByPoint(at.set(o.seat[k * 4] - wide, o.seat[k * 4 + 1] - 2, o.seat[k * 4 + 2] - wide))
      box.expandByPoint(at.set(o.seat[k * 4] + wide, o.seat[k * 4 + 1] + o.shape[k * 4 + 2] + o.shape[k * 4 + 3], o.seat[k * 4 + 2] + wide))
    }
    g.boundingSphere = box.getBoundingSphere(new T.Sphere())
    const mesh = new T.Mesh(g, material)
    mesh.name = 'Houses far off'
    mesh.matrixAutoUpdate = false
    return mesh
  }

  let job = null, last = null
  function work(p, until) {
    if (!farAt || hypot(p.x - farAt.x, p.z - farAt.z) > 260) { outline(p); return false }
    if (!last || hypot(p.x - last.x, p.z - last.z) > 6) {
      last = { x: p.x, z: p.z }
      for (const q of placesNear(p.x, p.z, near)) if (!q.gate && !live.has(q.id)) live.set(q.id, { v: village(q) })
      for (const t of [...live.values()]) if (job?.t !== t && hypot(t.v.place.x - p.x, t.v.place.z - p.z) > away) drop(t)
    }
    if (!job) for (const t of live.values()) if (!t.ready) { job = { t, it: raise(t) }; break }
    while (job && performance.now() < until) if (job.it.next().done) job = null
    return !job && ![...live.values()].some((t) => !t.ready)
  }
  function update(p, t) {
    for (const q of live.values()) if (q.ready) {
      q.rows.update(p)
      if (q.v.turning) q.v.turning.rotation.z = -t * 0.55 - q.v.mill.phase
    }
  }
  return {
    group, work, update, skyline, live, far,
    all(p) { for (let i = 0; i < 9 && !work(p, performance.now() + 1e6); i++) continue; for (const q of live.values()) q.rows?.update(p, true) },
    *arrive(p) { for (let i = 0; i < 60 && !work(p, performance.now() + 12); i++) yield; for (const q of live.values()) if (q.rows) yield* q.rows.arrive(p) },
    // Whether the houses round a point are up.
    standing: (p, reach) => placesNear(p.x, p.z, reach).every((q) => q.gate || live.get(q.id)?.ready),
    stats: () => ({ villages: live.size, far: far.reduce((n, m) => n + m.geometry.instanceCount, 0) }),
  }
}
