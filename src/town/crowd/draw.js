// Draws the crowd: any number of people from the one stock of clothes and
// movements (store.js), a piece at a time. All the doublets of one cut are
// one draw, all the flat caps another, whoever is wearing them.
//
// Three small textures say who is who: `looks` holds each person's colours
// and build and changes only when they do; `stances` where they are and which
// rows of the movement table they are between, written every frame; `list`
// which people each draw is for. The list is made as each view is drawn (the
// screen, the mirror of the river, the shadow map), from the people that view
// can see, so nobody costs anything where they are not seen.
import * as T from 'three'
import { dressMaterial } from '../../players.js'
import { lookTexels } from './dress.js'
import { begin, stock, work } from './store.js'
import { unroll } from '../../world/unroll.js'

const { ceil } = Math
export const stanceTexels = 5
// The distance, in metres, at which each lighter weight of mesh takes over.
export const reach = [10, 27]
// Past this a collar, a hand or a beard is smaller than a dot, and is left
// out. Nor do they show in a shadow.
const smallTo = 50
const small = /^(neck|hands|beard|carry\.(stick|crutch|book|bowl))/
const listWide = 64

const f = (x) => (Number.isInteger(x) ? x + '.' : String(+x.toFixed(5)))
function vertexCode() {
  const { joints, boneCount, table, man } = stock
  const at = (i) => 'vec3(' + joints[i].map(f).join() + ')'
  return unroll(`
attribute vec4 bone, paint, stuff;
uniform highp sampler2D crowdMoves, crowdLooks, crowdStances, crowdList;
uniform int crowdFirst;
const vec3 crowdJoints[${joints.length}]=vec3[${joints.length}](${joints.map((_, i) => at(i)).join()});
const float hipHeight=${f(man.hip)};
int crowdWho;
vec4 crowdLook(int i){return texelFetch(crowdLooks,ivec2(i,crowdWho),0);}
vec4 crowdStance(int i){return texelFetch(crowdStances,ivec2(i,crowdWho),0);}
// A bone's three rows from the movement table, eased between two frames.
void crowdBone(float b,float row,out vec4 x,out vec4 y,out vec4 z){
  float v=(row+.5)*${(1 / table.height).toExponential(8)};
  float u=b*3.+.5;
  x=textureLod(crowdMoves,vec2(u*${(1 / (3 * boneCount)).toExponential(8)},v),0.);
  y=textureLod(crowdMoves,vec2((u+1.)*${(1 / (3 * boneCount)).toExponential(8)},v),0.);
  z=textureLod(crowdMoves,vec2((u+2.)*${(1 / (3 * boneCount)).toExponential(8)},v),0.);
}
// Which of the four tables of a stance moves this bone: legs and skirts,
// trunk and head, left arm, right arm.
int crowdPart(float b){
  if(b<.5||(b>8.5&&b<14.5)||b>17.5) return 0;
  if(b<2.5||b>16.5) return 1;
  return b<5.5||(b>14.5&&b<15.5)?2:3;
}
vec3 crowdP, crowdN;
vec4 crowdTint;
void crowdPose(vec3 p,vec3 n,vec4 rows,vec4 build,vec4 bearing,float armsOut,float yaw,float nod,out vec3 op,out vec3 on){
  vec4 hx,hy,hz;
  crowdBone(0.,rows.x,hx,hy,hz);
  vec3 hip=vec3(dot(hx,vec4(0.,hipHeight,0.,1.)),dot(hy,vec4(0.,hipHeight,0.,1.)),dot(hz,vec4(0.,hipHeight,0.,1.)));
  op=on=vec3(0.);
  for(int i=0;i<2;i++){
    float w=i==0?1.-bone.z/255.:bone.z/255.;
    if(w<.002) continue;
    float b=i==0?bone.x:bone.y;
    int part=crowdPart(b);
    vec3 q=p,m=n;
    // The head turns and nods on the neck.
    if(b>1.5&&b<2.5&&(yaw!=0.||nod!=0.)){
      vec3 o=q-crowdJoints[2];
      float c=cos(nod),s=sin(nod);
      o.yz=vec2(c*o.y-s*o.z,s*o.y+c*o.z);m.yz=vec2(c*m.y-s*m.z,s*m.y+c*m.z);
      c=cos(yaw);s=sin(yaw);
      o.xz=vec2(c*o.x+s*o.z,c*o.z-s*o.x);m.xz=vec2(c*m.x+s*m.z,c*m.z-s*m.x);
      q=o+crowdJoints[2];
    }
    // Arms held clear of a full gown. What hangs from a hand goes with it.
    if(part>1&&armsOut!=0.){
      float a=part==2?-armsOut:armsOut;
      float c=cos(a),s=sin(a);
      vec3 o=crowdJoints[part==2?3:6],g=(b>14.5?crowdJoints[int(b+.5)]:q)-o;
      vec2 to=vec2(c*g.x-s*g.y,s*g.x+c*g.y)-g.xy;
      q.xy+=to;
      if(b<14.5) m.xy=vec2(c*m.x-s*m.y,s*m.x+c*m.y);
    }
    vec4 x,y,z;
    crowdBone(b,part==0?rows.x:part==1?rows.y:part==2?rows.z:rows.w,x,y,z);
    q=vec3(dot(x,vec4(q,1.)),dot(y,vec4(q,1.)),dot(z,vec4(q,1.)));
    m=vec3(dot(x.xyz,m),dot(y.xyz,m),dot(z.xyz,m));
    if(part==0){
      // A longer or shorter leg, and hips wider or narrower.
      q.yz*=build.x;
      if(b>8.5&&b<14.5) q.x+=(b<11.5?-1.:1.)*bearing.y;
    }else{
      if(part>1){
        q.y+=build.z;
        q.x+=(part==2?-1.:1.)*bearing.x;
      }else if(b>1.5&&b<2.5) q.y+=build.w;
      // Bend the back from the hips, and keep the head up.
      float a=bearing.z;
      if(a!=0.){
        float c=cos(a),s=sin(a);
        q.yz=vec2(c*(q.y-hipHeight)-s*q.z+hipHeight,s*(q.y-hipHeight)+c*q.z);
        m.yz=vec2(c*m.y-s*m.z,s*m.y+c*m.z);
      }
      q=vec3(dot(hx,vec4(q,1.)),dot(hy,vec4(q,1.)),dot(hz,vec4(q,1.)));
      m=vec3(dot(hx.xyz,m),dot(hy.xyz,m),dot(hz.xyz,m));
      q.yz+=(build.x-1.)*hip.yz;
    }
    op+=w*q;
    on+=w*m;
  }
}
void crowdStand(){
  int k=crowdFirst+gl_InstanceID;
  crowdWho=int(texelFetch(crowdList,ivec2((k/4)%${listWide},k/${4 * listWide}),0)[k%4]+.5);
  vec4 build=crowdLook(19),bearing=crowdLook(20);
  vec4 fit=crowdLook(21);
  float armsOut=fit.x;
  vec4 place=crowdStance(0),turn=crowdStance(1),lean=crowdStance(4);
  // Widen the part to its wearer, about the bone it hangs on.
  float zone=bone.w/17.,below=floor(zone);
  int i=int(below);
  vec4 pair=crowdLook(11+i/2);
  vec2 wide=(i&1)==0?pair.xy:pair.zw;
  if(zone>below){
    vec2 next=(i&1)==0?pair.zw:crowdLook(12+i/2).xy;
    wide=mix(wide,next,zone-below);
  }
  int home=int(bone.x+.5);
  vec3 joint=home<${joints.length}?crowdJoints[home]:vec3(0.);
  if(home<3&&zone<13.5) joint=vec3(0.,hipHeight,0.);
  vec3 p=position,n=normal.xyz;
  if(i==14){
    // Fit in rest space so the cheeks and jaw turn with the head.
    // Fade the changes above the temples where the hat is fitted.
    vec3 h=p-joint;
    vec4 profile=crowdLook(22);
    float front=smoothstep(.028,.079,h.z);
    float lower=1.-smoothstep(-.027,.053,h.y);
    float mouth=front*(1.-smoothstep(.006,.024,abs(h.y-.008)))*(1.-smoothstep(.027,.051,abs(h.x)));
    float eyes=front*(1.-smoothstep(.01,.027,abs(h.y-.072)))*smoothstep(0.,.019,abs(h.x))*(1.-smoothstep(.04,.065,abs(h.x)));
    float width=1.+fit.y*(1.-.77*smoothstep(.05,.145,h.y))+.74*fit.w*lower+.66*profile.z*mouth;
    float nose=front*(1.-smoothstep(.002,.02,abs(h.x)))*(1.-smoothstep(.002,.03,abs(h.y-.043)));
    p.x=joint.x+h.x*width+sign(h.x)*eyes*crowdLook(23).w;
    p.y+=fit.z*min(0.,h.y-.091)+profile.w*(1.-smoothstep(.009,.06,abs(h.y-.021)));
    p.z+=profile.x*nose+profile.y*lower*front;
    n.x/=width;
    n.y/=1.+fit.z*(1.-smoothstep(.06,.1,h.y));
  }
  p.xz=joint.xz+(p.xz-joint.xz)*wide;
  n.xz/=wide;
  if(zone>13.5&&zone<14.5) p.y=joint.y+(p.y-joint.y)*wide.x;
  if(home==1&&p.y>hipHeight) p.y=hipHeight+(p.y-hipHeight)*build.y;
  bearing.z=mix(bearing.z,bearing.w,lean.x);
  armsOut*=1.-lean.w;
  vec3 op,on;
  crowdPose(p,n,crowdStance(2),build,bearing,armsOut,turn.z,lean.y,op,on);
  if(turn.w>.002){
    vec3 bp,bn;
    crowdPose(p,n,crowdStance(3),build,bearing,armsOut,turn.z,lean.y,bp,bn);
    op=mix(op,bp,turn.w);
    on=mix(on,bn,turn.w);
  }
  op*=place.w;
  // Someone who comes into being far down the street does so from a line.
  op.xz*=lean.z;
  crowdP=vec3(turn.y*op.x+turn.x*op.z,op.y,turn.y*op.z-turn.x*op.x)+place.xyz;
  crowdN=normalize(vec3(turn.y*on.x+turn.x*on.z,on.y,turn.y*on.z-turn.x*on.x));
  int region=int(mod(paint.w,16.)+.5);
  vec3 tone=paint.rgb/255.;
  crowdTint=vec4(2.*tone*tone*(region>0?crowdLook(region).rgb:vec3(1.)),1.);
  if(paint.w>=112.) crowdTint.rgb=crowdLook(23).rgb;
}
`)
}
function uniformsOf(owner, list) {
  return {
    crowdMoves: { value: stock.moves }, crowdLooks: { value: owner.looks }, crowdStances: { value: owner.stances },
    crowdList: { value: list }, crowdFirst: { value: 0 },
  }
}

// The close figures' own cloth, so the crowd's wool, linen and skin take the
// light as theirs do. Only where a vertex comes from is different.
function material(owner) {
  const m = dressMaterial.clone()
  m.onBeforeRender = () => {}
  m.uniformsOfCrowd = uniformsOf(owner, owner.lists.main.texture)
  m.onBeforeCompile = (shader, renderer) => {
    dressMaterial.onBeforeCompile(shader, renderer)
    Object.assign(shader.uniforms, m.uniformsOfCrowd)
    shader.vertexShader = shader.vertexShader
      .replace('attribute vec2 surface;', 'vec2 surface;')
      .replace('attribute vec4 worn;', 'vec4 worn;')
      .replace('void main() {', vertexCode() + 'void main() {\ncrowdStand();\nsurface=vec2(floor(paint.w/16.),stuff.x);worn=vec4(crowdLook(0).w,stuff.yzw);\nif(surface.x>6.5){surface.x=5.;worn.x=2.;}')
      .replace('#include <color_vertex>', 'vColor=crowdTint.rgb;')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=crowdN;')
      .replace('#include <begin_vertex>', 'vec3 transformed=crowdP;')
    // An eye: a dark iris in a white the lid shades.
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', `
      if(vWorn.x>1.5){
        vec2 p=(vWorn.yz-.5)*6.;
        float r=length(p),aa=clamp(.6*fwidth(r),.02,.5);
        vec3 iris=mix(vec3(.009,.006,.01),vColor.rgb*(1.3-.6*p.y),smoothstep(.44-aa,.44+aa,r));
        iris*=1.-.62*smoothstep(.72,1.,r);
        diffuseColor.rgb=mix(iris,vec3(.58,.53,.48),smoothstep(.98-aa,.98+aa,r))*clamp(.83-.45*p.y,.3,1.);
      }
      #include <normal_fragment_maps>`)
  }
  m.customProgramCacheKey = () => 'crowd'
  return m
}
function depth(owner) {
  const m = new T.MeshDepthMaterial({ side: T.DoubleSide })
  m.uniformsOfCrowd = uniformsOf(owner, owner.lists.shadow.texture)
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, m.uniformsOfCrowd)
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', vertexCode() + 'void main() {\ncrowdStand();')
      .replace('#include <begin_vertex>', 'vec3 transformed=crowdP;')
  }
  m.customProgramCacheKey = () => 'crowd depth'
  return m
}

function data(width, height, name) {
  const texture = new T.DataTexture(new Float32Array(4 * width * height), width, height, T.RGBAFormat, T.FloatType)
  texture.name = name
  texture.needsUpdate = true
  return texture
}
const matrix = new T.Matrix4(), frustum = new T.Frustum()

export function drawing(group, capacity) {
  begin()
  const owner = { looks: null, stances: null, lists: {} }
  const wears = [], heights = new Float32Array(capacity)
  let mesh = null, count = 0, all = false
  // Who may be drawn this frame, as places in the textures.
  const present = new Uint16Array(capacity)
  let counts, starts, slight
  function open() {
    owner.looks = data(lookTexels, capacity, 'crowd looks')
    owner.stances = data(stanceTexels, capacity, 'crowd stances')
    // Eleven pieces are the most anybody wears and carries.
    for (const view of ['main', 'mirror', 'shadow'])
      owner.lists[view] = { texture: data(listWide, ceil((3 * capacity) / listWide), 'crowd list'), draws: [], length: 0 }
    counts = new Uint16Array(stock.names.length * stock.tiers)
    starts = new Uint16Array(counts.length)
    slight = stock.names.map((name) => small.test(name))
    mesh = new T.Mesh(stock.geometry, material(owner))
    mesh.name = 'Crowd'
    mesh.customDepthMaterial = depth(owner)
    mesh.frustumCulled = false
    mesh.castShadow = mesh.receiveShadow = true
    mesh.matrixAutoUpdate = false
    mesh.onBeforeRender = (renderer, scene, camera) => {
      // The river's mirror camera is marked in river.js and uses the lighter LOD.
      const isMirror = !!camera.userData?.mirror
      const view = isMirror ? 'mirror' : 'main'
      see(camera, owner.lists[view], camera, isMirror ? 1 : 0)
      mesh.material.uniformsOfCrowd.crowdList.value = owner.lists[view].texture
      mesh.drawing = owner.lists[view]
    }
    mesh.onAfterRender = (renderer, scene, camera, geometry, used) => issue(renderer, used, mesh.drawing)
    mesh.onBeforeShadow = (renderer, object, camera, shadowCamera) => see(shadowCamera, owner.lists.shadow, camera, 1)
    mesh.onAfterShadow = (renderer, object, camera, shadowCamera, geometry, used) => issue(renderer, used, owner.lists.shadow)
    group.add(mesh)
    all = true
  }
  const sphere = new T.Sphere(new T.Vector3(), 1.35)
  // Sort the people this view can see into one run for each piece.
  function see(camera, list, eye, lighter) {
    list.draws.length = 0
    list.length = 0
    if (!count) return
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth)
    const { data: stances } = owner.stances.image, e = eye.matrixWorld.elements
    const near = reach[0] ** 2, mid = reach[1] ** 2, full = lighter ? 0 : smallTo ** 2
    counts.fill(0)
    let seen = 0
    for (let i = 0; i < count; i++) {
      const who = present[i], k = 4 * stanceTexels * who
      sphere.center.set(stances[k], stances[k + 1] + 0.9, stances[k + 2])
      if (!frustum.intersectsSphere(sphere)) continue
      const d = (stances[k] - e[12]) ** 2 + (stances[k + 2] - e[14]) ** 2 + (stances[k + 1] + 1 - e[13]) ** 2
      const tier = lighter ? (d < near ? 1 : 2) : d < near ? 0 : d < mid ? 1 : 2
      order[seen] = who
      bare[seen] = d > full ? 1 : 0
      weight[seen] = tier
      for (const piece of wears[who]) if (!bare[seen] || !slight[piece]) counts[piece * stock.tiers + tier]++
      seen++
    }
    let total = 0
    for (let k = 0; k < counts.length; k++) {
      starts[k] = total
      if (!counts[k]) continue
      const range = stock.ranges[(k / stock.tiers) | 0][k % stock.tiers]
      if (range[1]) list.draws.push(range[0], range[1], total, counts[k])
      total += counts[k]
    }
    const rows = list.texture.image.data
    for (let i = 0; i < seen; i++) for (const piece of wears[order[i]]) if (!bare[i] || !slight[piece]) rows[starts[piece * stock.tiers + weight[i]]++] = order[i]
    list.length = total
    list.seen = seen
    list.texture.needsUpdate = true
  }
  const order = new Uint16Array(capacity), weight = new Uint8Array(capacity), bare = new Uint8Array(capacity)
  // Three has bound the program, the textures and the mesh. Draw each run.
  function issue(renderer, used, list) {
    const { draws } = list
    // While its shader is being built the mesh is left out (game/warm.js).
    if (!draws.length || renderer.leftOut === mesh) return
    const gl = renderer.getContext()
    const program = renderer.properties.get(used).currentProgram
    const first = program?.getUniforms().map.crowdFirst
    if (!first) return
    let triangles = 0
    for (let i = 0; i < draws.length; i += 4) {
      gl.uniform1i(first.addr, draws[i + 2])
      gl.drawElementsInstanced(gl.TRIANGLES, draws[i + 1], gl.UNSIGNED_INT, 4 * draws[i], draws[i + 3])
      triangles += (draws[i + 1] / 3) * draws[i + 3]
    }
    first.cache[0] = undefined
    // Shadows are not in the renderer's own count of the frame either.
    renderer.info.render.calls += draws.length / 4
    renderer.info.render.triangles += triangles
  }
  return {
    get ready() {
      return all
    },
    get mesh() {
      return mesh
    },
    capacity,
    lists: owner.lists,
    // For the checks: who is down this frame, and what each wears.
    textures: owner,
    present: () => present.subarray(0, count),
    worn: (slot) => [...wears[slot]],
    // Begin a frame. False until the stock is made.
    start() {
      if (!all) {
        work(3)
        if (!stock.ready) return false
        open()
      }
      count = 0
      return true
    },
    dress(slot, pieces, { texels, height }) {
      wears[slot] = Uint8Array.from(pieces, (name) => stock.number[name])
      heights[slot] = height
      owner.looks.image.data.set(texels, 4 * lookTexels * slot)
      owner.looks.addUpdateRange(4 * lookTexels * slot, 4 * lookTexels)
      owner.looks.needsUpdate = true
    },
    // Set one person down. `now` and `was` are rows of the table for legs,
    // trunk, left arm and right arm, and `blend` the share of `was`.
    place(slot, x, y, z, angle, now, was, blend, yaw, nod, stride, breadth = 1, resting = 0) {
      const a = owner.stances.image.data
      let k = 4 * stanceTexels * slot
      a[k++] = x
      a[k++] = y
      a[k++] = z
      a[k++] = heights[slot]
      a[k++] = Math.sin(angle)
      a[k++] = Math.cos(angle)
      a[k++] = yaw
      a[k++] = blend
      for (let i = 0; i < 4; i++) a[k++] = now[i]
      for (let i = 0; i < 4; i++) a[k++] = was[i]
      a[k++] = stride
      a[k++] = nod
      a[k++] = breadth
      a[k++] = resting
      present[count++] = slot
    },
    end() {
      mesh.visible = count > 0
      if (count) owner.stances.needsUpdate = true
    },
    dispose() {
      mesh?.removeFromParent()
      mesh?.material.dispose()
      mesh?.customDepthMaterial.dispose()
      for (const t of [owner.looks, owner.stances, ...Object.values(owner.lists).map((l) => l.texture)]) t?.dispose()
    },
  }
}
