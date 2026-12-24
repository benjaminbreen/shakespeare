// The sward: real blades of grass near the eye, standing where the ground
// sheets are painted green. See notes/undergrowth.md.
//
// Two instanced meshes of small tufts, a close thick one and a wider thin
// one, each a disc carried ahead of the camera. A tuft's place is a jittered
// lattice worked out in the vertex shader, so it stays on its own spot of
// ground and nothing is rebuilt as Will walks.
//
// Where grass may grow, and the height of the floor there, are kept in a
// small texture round Will, filled a few rows a frame from the same rules
// that paint the ground: the survey's sheet (city.js), the yards' turf and
// Bankside's gardens (bankside/ground.js).
import * as T from 'three'
import { stocks, wet } from '../places/craft.js'
import { breeze, wind, gustGLSL, wakeGLSL, wakeUniforms } from '../world/air.js'
import { warm } from '../world/chunks.js'
import { gardenAt } from '../bankside/ground.js'
import { wharfEdge } from '../south/plan.js'
import { frame } from '../world/thames.js'
import * as outside from '../country/index.js'

const { abs, floor, hypot, max, min, PI } = Math

// The window of ground the shader can read: `span` texels each way.
const span = 80, texel = 0.75, size = span * texel
// Texels filled a frame, and how far Will walks before it is filled again.
const share = 400, slack = 4
// The close disc and the wide one: lattice cells each way, metres a cell,
// blades a tuft, half-width of a blade, and how far its blades spread.
const rings = [
  { name: 'Sward', cells: 50, step: 0.26, blades: 10, bent: 5, wide: 0.0048, spread: 0.16, full: 0.66 },
  { name: 'Sward beyond', cells: 50, step: 0.66, blades: 5, bent: 0, wide: 0.011, spread: 0.36, full: 0.6 },
]

// Kinds of place (layers.js) where nothing grows, and where grass is kept
// short, with the room to leave beyond their radius.
const bare = { market: 2, innyard: 2, laystall: 1, conduit: 2, bridge: 2, scaffold: 2, alley: 1, skittles: 1, stall: 1.5 }
const short = { linen: 1, pitch: 2, butts: 3, tenters: 1, churchyard: 1 }

const clock = { value: 0 }

// One tuft. A bent blade is three triangles, with a waist where it turns
// over; a straight one is a single triangle. They take turns, so a third of
// the blades is a fair sample of both.
function tuft(blades, bent) {
  const blade = [], index = [], ends = []
  for (let i = 0; i < blades; i++) {
    const k = blade.length / 3
    // Which blade, which side of it, and how far up.
    if (i < bent * 2 && !(i & 1)) {
      blade.push(i, -1, 0, i, 1, 0, i, -0.62, 0.56, i, 0.62, 0.56, i, 0, 1)
      index.push(k, k + 1, k + 3, k, k + 3, k + 2, k + 2, k + 3, k + 4)
    } else {
      blade.push(i, -1, 0, i, 1, 0, i, 0, 1)
      index.push(k, k + 1, k + 2)
    }
    ends.push(index.length)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(blade.length), 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(blade.length), 3))
  g.setAttribute('blade', new T.Float32BufferAttribute(blade, 3))
  g.setIndex(index)
  g.userData.third = ends[Math.round(blades / 3) - 1]
  return g
}

function material(ring, uniforms) {
  const paint = stocks()
  const m = new T.MeshLambertMaterial({ side: T.DoubleSide })
  const half = (ring.cells * ring.step) / 2
  const n = (v) => v.toFixed(4)
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms, {
      powder: { value: paint.noise }, soilMap: { value: paint.earth.map },
      waterFilm: wet, breeze, uSward: clock,
    }, wakeUniforms)
    s.vertexShader =
      gustGLSL + wakeGLSL +
      `attribute vec2 cell; attribute vec3 blade;
uniform sampler2D lawn,powder,soilMap; uniform vec3 lawnAt; uniform float waterFilm,uSward;
varying vec3 vSward;
vec3 swardPos;
vec4 toss(vec2 p){
  vec4 q=fract(p.xyxy*vec4(.1031,.1030,.0973,.1099));
  q+=dot(q,q.wzxy+33.33);
  return fract((q.xxyz+q.yzzw)*q.zywx);
}
float grain(vec2 p){return textureLod(powder,p,0.).r;}
float hum(vec2 q){return (grain(q)-.557)*3.6;}
float twin(vec2 p){
  vec2 a=vec2(.8*p.x-.6*p.y,.6*p.x+.8*p.y);
  vec2 b=vec2(.28*p.x+.96*p.y,-.96*p.x+.28*p.y)*1.37+.31;
  return (grain(a)+grain(b)-1.114)*2.6;
}
float wide(vec2 p,float lod){
  vec2 a=vec2(.8*p.x-.6*p.y,.6*p.x+.8*p.y);
  vec2 b=vec2(.28*p.x+.96*p.y,-.96*p.x+.28*p.y)*1.37+.31;
  return (textureLod(powder,a,lod).r+textureLod(powder,b,lod+.5).r-1.114)*2.6;
}
` +
      s.vertexShader.replace(
        '#include <beginnormal_vertex>',
        `vec3 objectNormal=vec3(0.,1.,0.);
  swardPos=vec3(0.,-1000.,0.); vSward=vec3(0.);
  {
    // The disc lies ahead of the camera, over what it looks at.
    vec2 ahead=-vec2(viewMatrix[0][2],viewMatrix[2][2]);
    vec2 centre=cameraPosition.xz+ahead/max(length(ahead),.001)*${n(half * 0.55)};
    vec2 world=cell+floor((centre-cell*${n(ring.step)})/${n(half * 2)}+.5)*${n(ring.cells)};
    vec4 own=toss(world+${n(ring.step * 7)});
    vec2 at=(world+own.xy)*${n(ring.step)};
    float rim=1.-smoothstep(${n(half * ring.full)},${n(half * 0.98)},distance(at,centre));
    vec2 uv=(at-lawnAt.xy)/${n(size)};
    if(rim>0.&&all(greaterThan(uv,vec2(0.)))&&all(lessThan(uv,vec2(1.)))){
      vec4 ground=textureLod(lawn,uv,0.);
      // Nothing is worked out for a tuft out of sight.
      vec4 seen=projectionMatrix*viewMatrix*vec4(at.x,lawnAt.z+ground.a+.1,at.y,1.);
      if(ground.r>.4&&all(lessThan(abs(seen.xy),vec2(seen.w+1.)))){
      float kind=texelFetch(lawn,ivec2(uv*${n(span)}),0).b;
      vec3 colour; float turf,rank,lush;
        if(kind<1.){
          // The survey's sheet: the same sums as the ground material
          // (places/craft.js), so a blade takes the colour under it.
          float broad=.62*wide(at*.019+.2,2.4)+.45*wide(at*.0067+.53,3.4);
          float blot=twin(at*.083+.6+.25*vec2(broad,-broad));
          vec2 skew=vec2(.8*at.x-.6*at.y,.6*at.x+.8*at.y)+.7*vec2(broad,blot);
          vec2 turn=vec2(.28*at.x+.96*at.y,-.96*at.x+.28*at.y)+.5*vec2(blot,-broad);
          float fine=.62*(hum(skew*.41)+hum(turn*.57+.4));
          float fleck=.62*(hum(turn*1.7+.3)+hum(skew*2.33+.7));
          float tussock=twin(skew*.29+.17+.3*vec2(fine,blot));
          turf=smoothstep(.64,.4,ground.g+.1*broad+.07*blot+.035*fine);
          float hollow=smoothstep(-.1,.8,broad+.35*blot);
          vec3 grass=mix(vec3(.2,.19,.075),vec3(.12,.15,.05),smoothstep(-.5,.6,blot+.4*broad+.3*fine));
          grass=mix(grass,vec3(.085,.115,.04),hollow*.7)*(1.+.16*broad);
          float straw=smoothstep(.25,.75,tussock+.25*fleck-.3*hollow);
          grass=mix(grass,vec3(.33,.28,.13)*(.9+.2*fine),straw*.7);
          colour=grass*(.9+.22*fleck);
          float bald=smoothstep(.55,.9,-tussock+.45*fleck-.2*hollow);
          turf*=1.-.85*bald;
          rank=smoothstep(.15,.85,tussock+.5*hollow+.3*broad);
          lush=straw;
        }else{
          // Bankside's gardens (lane.js), in the bank's own numbers.
          vec2 p=vec2(at.y-(${n(frame.z)}),${n(frame.x)}-at.x);
          vec3 blot=textureLod(powder,p*.087,0.).rgb,fleck=textureLod(powder,p*.57,0.).rgb;
          float tufts=smoothstep(.33,.71,.53*blot.r+.31*fleck.r);
          vec3 earth=textureLod(soilMap,p*.42,4.).rgb*vec3(.42,.31,.24)*(.76+.5*fleck.g);
          colour=earth*mix(vec3(.68,.97,.56),vec3(.38,.7,.33),tufts)*(.65+.55*fleck.b)*(.72+blot.g*.55)*1.35;
          turf=smoothstep(.2,.75,blot.r+.25*fleck.g)*.5+.5;
          rank=smoothstep(.55,.8,blot.b); lush=rank*.4;
        }
        // Ragged toward the worn ground and the roads, and no blade where
        // the floor is bare.
        float here=smoothstep(.45,.7,ground.r)*smoothstep(0.,.6,turf);
        float tall=rim*(.55+.45*turf)*min(1.,.35+.65*ground.r);
        if(own.z<here*1.25-.05&&tall>.04){
          vec4 lot=toss(world*1.37+blade.x*17.31+3.1);
          float a=(blade.x+lot.x)*${n((2 * PI) / ring.blades)}+own.w*6.283;
          vec2 out_=vec2(cos(a),sin(a));
          float t=blade.z;
          // Short where grazed, longer in rank patches.
          float h=mix(.072,.15,smoothstep(.2,.8,own.w*.5+.5*grain(at*.31)));
          h=mix(h,.17+.1*lot.w,rank*rank*step(.35,lot.y));
          h*=tall*(.7+.6*lot.z)*(ground.r<.75?.75:1.);
          float lean=.12+1.05*lot.y*lot.y;
          vec2 root=at+out_*${n(ring.spread)}*sqrt(lot.z);
          vec3 base=vec3(root.x,lawnAt.z+ground.a-.012,root.y);
          float gust=streetGust(uSward-.3,root);
          float ripple=sin(uSward*2.1-dot(root,vec2(1.3,1.1))+lot.x);
          vec2 push=draught(base+vec3(0.,1.,0.));
          vec2 sway=downwind*(.55*gust+(.12+.2*gust)*ripple)+2.4*push;
          vec2 bend=out_*lean*h*t*t+sway*h*t*t*1.3;
          float droop=min(.6*h,.35*dot(bend,bend)/max(h,.01));
          vec2 side=vec2(-out_.y,out_.x)*blade.y*${n(ring.wide)}*(.7+.6*lot.w)*(1.-.4*t)*(.5+.5*rim);
          swardPos=base+vec3(bend.x+side.x,h*(t-.15*lean*t*t)-droop*t*t,bend.y+side.y);
          objectNormal=normalize(vec3(out_.x*.35*(t-.3)*2.,1.,out_.y*.35*(t-.3)*2.));
          // Dark at the root, light and a little yellow at the tip.
          vec3 tip=colour*1.3+vec3(.012,.01,.002)*(.4+lush+lot.w);
          colour=mix(colour*.7,tip,t)*(.82+.4*lot.z);
          if(lot.w>.94) colour=mix(colour,vec3(.27,.2,.085),.5*t+.2);
          vSward=colour*(1.-.2*waterFilm);
        }
      }
    }
  }
  // The mesh may hang under a turned node; the sums above are in the world.
  objectNormal=objectNormal*mat3(modelMatrix);`,
      ).replace('#include <begin_vertex>', 'vec3 transformed=(swardPos-modelMatrix[3].xyz)*mat3(modelMatrix);')
    s.fragmentShader =
      'varying vec3 vSward;\n' +
      s.fragmentShader
        .replace('#include <color_fragment>', 'diffuseColor.rgb=vSward;')
        // Light both faces of a blade by the normal it was given.
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal *= faceDirection; nonPerturbedNormal = normal;')
  }
  m.customProgramCacheKey = () => 'sward-2-' + ring.step
  return m
}

// `context` is the quarter's (layers.js), with the survey's own plan.
export function sward(context) {
  const { bank, district, plan, height, solid, spots, heart, cover, lawns, covered } = context
  const data = new Uint16Array(span * span * 4), back = new Float32Array(span * span * 4)
  const lawn = new T.DataTexture(data, span, span, T.RGBAFormat, T.HalfFloatType)
  lawn.magFilter = lawn.minFilter = T.LinearFilter
  lawn.needsUpdate = true
  // The window's south-west corner, and the height its texels count from.
  const lawnAt = { value: new T.Vector3(1e6, 1e6, 0) }
  const uniforms = { lawn: { value: lawn }, lawnAt }

  const group = new T.Group()
  group.name = 'Sward'
  const one = new T.Matrix4()
  const meshes = rings.map((ring) => {
    const count = ring.cells * ring.cells
    const geo = tuft(ring.blades, ring.bent)
    const cell = new Float32Array(count * 2)
    for (let i = 0; i < count; i++) {
      cell[2 * i] = i % ring.cells
      cell[2 * i + 1] = floor(i / ring.cells)
    }
    geo.setAttribute('cell', new T.InstancedBufferAttribute(cell, 2))
    const m = material(ring, uniforms)
    const mesh = new T.InstancedMesh(geo, m, count)
    for (let i = 0; i < count; i++) mesh.setMatrixAt(i, one)
    mesh.name = ring.name
    mesh.frustumCulled = false
    mesh.receiveShadow = true
    mesh.matrixAutoUpdate = false
    mesh.visible = false
    mesh.raycast = () => {}
    group.add(mesh)
    warm(group, m)
    return mesh
  })
  district.add(group)

  // What the ground is at a point: how far grass may grow there, 0 to 1,
  // its colour's number, the kind of sheet and the floor's height.
  const found = { amount: 0, tone: 0, kind: 0, y: 0 }
  const tint = new T.Color()
  const ditches = plan.ditches || []
  let local = []
  function probe(x, z) {
    found.amount = 0
    found.tone = 0.3
    found.kind = 0
    // The country's turf, for whichever of the two swards is on its side.
    if (outside.beyond(x, z) > 0) {
      if (bank !== x < outside.midstream(z)) return found
      found.amount = outside.turf(x, z)
      found.tone = 0.2
      found.y = outside.height(x, z) - 0.03
      return found
    }
    if (bank) {
      // The bank's own numbers (world/thames.js), worked out in place.
      found.y = height(x, z) - 0.005
      const garden = gardenAt(z - frame.z, frame.x - x)
      if (garden > 0) {
        found.amount = garden
        found.kind = 2
      }
    } else if (x > wharfEdge && x < 500 && z > -944 && z < 706 && (x >= 41 || abs(z) >= 207)) {
      tint.setHex(cover(x, z))
      found.amount = 1
      found.tone = tint.b / max(tint.g, 0.001)
      found.y = height(x, z) - 0.072
    } else {
      // The hand-built heart. Its painted plan (places/land.js) has no
      // grass on it, only earth and stone, so here grass is the yards' turf.
      found.y = height(x, z) - 0.002
    }
    // Turf laid over whatever is there (yards.js).
    const laid = lawns?.at?.(x, z)
    if (laid && laid.amount > 0.15) {
      // A yard's turf fades out at its edge; the blades thin with it.
      const thin = 0.42 + 0.58 * laid.amount
      found.amount = found.kind === 2 ? thin : max(found.amount, thin)
      found.tone = laid.tone
      found.kind = 0
      found.y = laid.y
    }
    if (found.amount <= 0) return found
    // A way is laid half a metre wider than the road (city.js).
    if (plan.street(x, z, bank ? 0.5 : 0.8) || (!bank && x > 188 && x < 263 && abs(z + 319) < 15)) found.amount = 0
    else if (solid(x, z, 0.4) || (heart && heart.obstruction(x, z, 0.4)) || covered?.(x, z)) found.amount = 0
    else {
      for (const p of ditches) {
        const u = x - p.x, v = z - p.z
        if (abs(u * p.c - v * p.s) < p.a + 0.6 && abs(u * p.s + v * p.c) < p.b + 0.6) found.amount = 0
      }
      for (const s of local) {
        const d = hypot(s.x - x, s.z - z) - (s.r || 6)
        if (bare[s.kind] !== undefined && d < bare[s.kind]) found.amount = 0
        else if (short[s.kind] !== undefined && d < short[s.kind]) found.amount = min(found.amount, 0.72)
      }
    }
    return found
  }

  // Filling the window, a share of its texels each frame.
  let filling = false, next = 0, cx = 0, cz = 0, base = 0, stamp = -1, atX = 1e9, atZ = 1e9, age = 0, turfed = 0, reach = false
  function begin(p) {
    filling = true
    next = 0
    turfed = 0
    cx = Math.round(p.x / texel) * texel - size / 2
    cz = Math.round(p.z / texel) * texel - size / 2
    base = outside.beyond(p.x, p.z) > 0 ? outside.height(p.x, p.z) : height(p.x, p.z)
    atX = p.x
    atZ = p.z
    age = 0
    stamp = lawns?.stamp ?? 0
    local = spots.filter((s) => (bare[s.kind] !== undefined || short[s.kind] !== undefined) && hypot(s.x - p.x, s.z - p.z) < size + (s.r || 6))
  }
  function fill(budget) {
    for (const end = min(span * span, next + budget); next < end; next++) {
      const i = next % span, j = floor(next / span)
      const x = cx + (i + 0.5) * texel, z = cz + (j + 0.5) * texel
      const f = probe(x, z)
      back[4 * next] = f.amount
      back[4 * next + 1] = f.tone
      back[4 * next + 2] = f.kind
      back[4 * next + 3] = f.y - base
      if (f.amount > 0.6 && hypot(x - atX, z - atZ) < 24) turfed++
    }
    if (next < span * span) return
    filling = false
    for (let k = 0; k < data.length; k++) data[k] = T.DataUtils.toHalfFloat(back[k])
    lawn.needsUpdate = true
    lawnAt.value.set(cx, cz, base)
    reach = turfed > 0
  }

  let lite = false, stage = null
  import('../game/stage.js').then((m) => (stage = m)).catch(() => {})

  // For the checks, which find the group in the scene.
  group.userData.probe = (x, z) => ({ ...probe(x, z) })
  group.userData.reach = () => reach
  return {
    group,
    update(p, instant) {
      clock.value = wind.value
      const moved = hypot(p.x - atX, p.z - atZ)
      age++
      if (instant || moved > 20) {
        begin(p)
        fill(span * span)
      } else if (!filling && (moved > slack || stamp !== (lawns?.stamp ?? 0) || age > 240)) begin(p)
      if (filling) fill(share)
      // The light setting draws a third of the blades.
      if (!!stage?.lite !== lite) {
        lite = !!stage.lite
        for (const m of meshes) m.geometry.setDrawRange(0, lite ? m.geometry.userData.third : Infinity)
      }
      for (const m of meshes) m.visible = reach
    },
    dispose() {
      group.removeFromParent()
      lawn.dispose()
      for (const m of meshes) {
        m.geometry.dispose()
        m.material.dispose()
        m.dispose()
      }
    },
  }
}
