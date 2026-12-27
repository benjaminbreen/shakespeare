import { farPlane } from './world/true-depth.js'
import { firelight } from './things/firelight.js'
import * as T from 'three'
import { glow, wet, wind, indoors, breeze } from './places/craft.js'
import { card } from './world/budget.js'
import { S } from './settings.js'
import { rain } from './places/effects.js'
import { dust } from './places/dust.js'
import { casting } from './world/chunks.js'
import { skyFragment } from './sky.js'
import { ripples } from './motion.js'
import { level as surface, bands, strokes, wakes, drops } from './thames-water.js'
import { finishingPass } from './finish.js'
import { heightAt } from './world/ground.js'
import { birds, seabirds } from './creatures/flying.js'
import { vantage } from './world/vantage.js'
import { radiance, closeUp } from './world/radiance.js'
import { survey, kindle } from './world/lanterns.js'
import { unroll } from './world/unroll.js'
import { frame, haze as londonHaze, riverInSight, midstream, toWorld } from './world/thames.js'
import { westWater, eastWater } from './world/riverways.js'
import * as country from './country/index.js'
import { bend } from './country/water.js'
import { water as thames, wharfEdge } from './south/plan.js'
import { bridgeZ, bay, spans, siding, starlingHalf, starlingReach } from './bridge/plan.js'

const vec = (x, y, z) => new T.Vector3(x, y, z)
// The height of the river in Bankside's own numbers, in which the reach
// is drawn: the water, its piers and the wake of the wherry. The reach
// stands in the world by the frame in world/thames.js.
// Sky and river share cloud banks and slope noise with Monsoon. Shade to
// linear RGB for both the mirror texture and the final painterly grade.
// `here` is a point of the water in the reach's own numbers, and `world`
// the same point in the world's. `turn` takes a direction of the world
// into the reach's numbers.
const vertex = unroll(`
varying vec3 world, here;
varying vec2 slope;
uniform float time;
uniform vec3 origin;
uniform vec4 bands[4];
void main(){
  vec3 p=position+origin;
  float swell=0.;
  slope=vec2(0.);
  for(int i=0;i<4;i++){
    vec4 b=bands[i];
    float a=dot(b.xy,p.xz)+time*b.w;
    swell+=sin(a)*b.z;
    slope+=cos(a)*b.xy*b.z;
  }
  here=p+vec3(0.,swell,0.);
  vec4 w=modelMatrix*vec4(position.x,position.y+swell,position.z,1.);
  world=w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w;
}`)
const waterShader = unroll(`
varying vec3 world, here; varying vec2 slope;
uniform sampler2D reflection, chop;
uniform mat4 reflectMatrix;
uniform mat3 turn;
uniform vec3 sunDir, haze;
uniform vec4 vessel;
uniform vec4 wakes[${wakes.length}], strokes[4];
uniform float time,dusk,darkness,speed,level,storm,overcast;
void main(){
  vec2 pos=here.xz;
  float d=length(cameraPosition-world);
  vec3 v=turn*normalize(cameraPosition-world);
  vec3 n1=texture2D(chop,pos*vec2(.055,.13)+vec2(-.023,.006)*time).rgb-.5;
  vec3 n2=texture2D(chop,pos*vec2(.126,.274)+vec2(.012,.032)*time+.21*n1.xy).rgb-.5;
  float wind=.84+.36*storm+.24*n1.z;
  vec2 rs=(wind*(n1.xy*.35+n2.xy*.17)+slope)*(.36+.64/(1.+.021*d));
  // Rain rings vanish before they get small enough to shimmer.
  if(storm>.28 && d<23.){
    vec2 q=pos*1.65;
    vec2 cell=floor(q);
    float seed=fract(52.982*fract(dot(cell,vec2(.06711,.00584))));
    vec2 offset=fract(q)-.5+.24*(fract(seed*vec2(7.4,13.1))-.5);
    float r=length(offset);
    float age=fract(time*(1.5+seed)+seed*23.);
    rs+=offset/max(.03,r)*sin(81.*(r-.32*age))*exp(-22.*abs(r-.32*age))
        *.18*(1.-age)*(storm-.28)*(1.-smoothstep(9.,23.,d));
  }
  vec2 f=vessel.zw;
  vec2 rel=pos-vessel.xy;
  vec2 beam=vec2(f.y,-f.x);
  float along=dot(f,rel),side=dot(beam,rel),across=abs(side);
  float wake=across-.68+.255*along+.38*n2.z+.08*sin(2.5*along+time*4.);
  float stern=clamp(-along,0.,17.);
  float wakeStrength=speed*(1.-smoothstep(2.,17.,stern))*(1.-smoothstep(.8,2.7,along));
  rs+=.16*sin(wake*11.-time*3.)*exp(-abs(wake))*wakeStrength*(beam*sign(side)+.255*f);
  float foam=wakeStrength*(.71*exp(-abs(wake)*4.8)+.22*exp(-abs(wake+.48)*7.));
  // Aerated water follows the stern between the two divergent waves.
  foam+=wakeStrength*smoothstep(1.9,3.1,stern)*.49*exp(-across/(.55+.058*stern));
  for(int i=0;i<4;i++){
    vec4 mark=strokes[i];
    float age=time-mark.z;
    if(age>=0. && age<2.45 && dot(pos-mark.xy,pos-mark.xy)<16.){
      vec2 p=pos-mark.xy-vec2(.19,.043)*age;
      float r=length(p);
      float phase=r-age*.63-.065 + (.14*n1.z+.21*n2.z)*min(1.,age);
      float ripple=exp(-7.*abs(phase))*mark.w*(1.-smoothstep(.12,2.45,age));
      rs+=.24*p/max(r,.01)*sin(phase*27.)*ripple;
      foam+=ripple*(.71+.34*cos(phase*20.))*(1.-smoothstep(.16,1.33,age));
    }
  }
  float shade=0.;
  for(int i=0;i<${wakes.length};i++){
    vec4 boat=wakes[i];
    vec2 p=pos-boat.xy;
    if(dot(p,p)>350.)continue;
    float strength=length(boat.zw);
    if(strength<.01)continue;
    vec2 front=boat.zw/strength;
    float u=dot(p,front),v=abs(dot(p,vec2(front.y,-front.x)));
    shade+=1.-smoothstep(.54,1.69,length(vec2(v,.29*u)));
    float lane=v-.94+.24*u+.2*n1.z;
    float wash=(1.-smoothstep(2.,4.2,u))*smoothstep(-17.,-3.,u)*strength;
    foam+=wash*(.74*exp(-abs(lane)*3.)+.21*exp(-v)*step(u,-2.5));
    rs+=.084*front*sin(lane*8.-time*2.)*wash*exp(-abs(lane));
  }
  // The current divides around the pointed timbers, then trails east.
  // The first and last arches end at a quay rather than another pier.
  float downstream=pos.x-${(bridgeZ - frame.z).toFixed(3)};
  if(downstream > -12. && downstream < 25.){
    float bay=${bay.toFixed(4)};
    float pierZ=abs(pos.y+bay*clamp(floor(.5-pos.y/bay),1.,${(spans - 1).toFixed(1)}));
    float end=abs(downstream)-${starlingReach.toFixed(1)};
    float distPier=max(end,pierZ-clamp(-.45*end,0.,${starlingHalf.toFixed(2)}));
    float rapids=exp(-1.73*abs(distPier+.28*n1.z));
    rapids+=exp(-2.*abs(pierZ-${(starlingHalf + 0.27).toFixed(2)}+.32*n2.z))*smoothstep(-3.,4.,downstream)*(1.-smoothstep(10.,24.,downstream));
    rs+=rapids*n2.xy*.39;
    foam+=.88*rapids;
    shade+=1.-smoothstep(${siding.toFixed(2)},7.6,abs(downstream));
  }
  vec3 N=normalize(vec3(-rs.x,1.,-rs.y));
  vec3 ray=reflect(-v,N);
  float fresnel=pow(1.-clamp(dot(N,v),0.,1.),3.1);
  vec4 uv=reflectMatrix*vec4(world.x,level,world.z,1.);
  vec2 screen=uv.xy/uv.w*.5+.5;
  vec2 offset=vec2((rs.x*v.z-rs.y*v.x)*.13, dot(rs,v.xz)*.37);
  // A ripple may not look past the water's edge on the near side. The mirror
  // sees only the dark underside of the bank there.
  vec3 back=vec3(cameraPosition.x-world.x,0.,cameraPosition.z-world.z);
  float away=(turn*back).z;
  float room=min(.8,away>0.?-pos.y/away:(pos.y+97.9)/max(-away,.001));
  vec4 bank=reflectMatrix*vec4(world.x+back.x*max(room,0.),level,world.z+back.z*max(room,0.),1.);
  float edge=(bank.y/bank.w*.5+.5-screen.y)*.92;
  offset.y=edge<0.?max(offset.y,edge):min(offset.y,edge);
  vec3 refl=texture2D(reflection,clamp(screen+offset,.002,.998)).rgb;
  float bars=sin(2.21*pos.y+1.6*n1.z+.37*time);
  vec3 deep=mix(vec3(.026,.091,.099),vec3(.154,.229,.18),.44+.55*n1.z+.13*bars);
  deep*=1.-.50*dusk-.86*darkness;
  vec3 color=mix(deep,refl,.27+.62*fresnel);
  float pier=min(max(abs(pos.x)-1.6,-pos.y-8.),max(abs(pos.x-29.)-1.6,-pos.y-8.));
  float shore=min(min(-pos.y,pier),pos.y+97.9);
  float dock=1.-smoothstep(.15,2.7,shore);
  float hull=length(vec2(across,along*.31));
  color*=1.-.48*dock-.47*(1.-smoothstep(.42,1.3,hull))-.37*min(shade,1.);
  float gleam=max(dot(ray,turn*sunDir),0.);
  float shine=pow(gleam,540.)*1.9+pow(gleam,52.)*.15;
  vec3 highlight=mix(vec3(1.,.8,.47),vec3(1.,.46,.17),dusk);
  highlight=mix(highlight,vec3(.27,.43,.86),darkness);
  color+=shine*highlight*(1.-.8*overcast);
  float bubbles=texture2D(chop,pos*vec2(.7,1.26)-vec2(time*.27,0.)+.28*n2.xy).a;
  float spray=smoothstep(-.21,.21,n1.z+n2.z*.8+bubbles*.3)*(.34+.66*bubbles);
  foam+=.31*exp(-abs(hull-.82)*13.)+.44*exp(-abs(shore-.15)*4.4);
  color=mix(color,vec3(.79,.88,.84)*(1.-.83*darkness-.28*dusk),min(.88,foam*spray));
  color=mix(color,haze,smoothstep(56.,210.,d)*.89);
  gl_FragColor=vec4(color,1.);
  #include <colorspace_fragment>
}`)

// The way to the sun or the moon, as it is drawn in the sky.
export const inTheSky = new T.Vector3(0, 1, 0)

// Leave out of a mirror view all that lies under the water: move the near side
// of what it sees to the surface (Lengyel, 2005). The mirror looks up from
// below, and a quay wall that goes down to the bed would stand in its way.
const waterline = new T.Plane(), corner = new T.Vector4(), cutting = new T.Vector4()
function clipBelow(mirror, y) {
  waterline.normal.set(0, 1, 0)
  waterline.constant = -y
  waterline.applyMatrix4(mirror.matrixWorldInverse)
  cutting.set(waterline.normal.x, waterline.normal.y, waterline.normal.z, waterline.constant)
  const P = mirror.projectionMatrix.elements
  corner.set((Math.sign(cutting.x) + P[8]) / P[0], (Math.sign(cutting.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14])
  cutting.multiplyScalar(2 / cutting.dot(corner))
  P[2] = cutting.x
  P[6] = cutting.y
  P[10] = cutting.z + 1
  P[14] = cutting.w
  mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
}

// The width of the sun's shadow map.
const shadowDetail = () => +S.picture.shadowDetail || (card.eased ? 2048 : card.shadows)

export function day(scene, renderer) {
  const light = new T.DirectionalLight(0xffe6bb, 2.1)
  light.castShadow = true
  light.shadow.mapSize.setScalar(shadowDetail())
  Object.assign(light.shadow.camera, { left: -31, right: 31, bottom: -31, top: 31, near: 0.1, far: 140 })
  light.shadow.camera.updateProjectionMatrix()
  light.shadow.normalBias = 0.016
  light.shadow.bias = -0.00019
  light.shadow.radius = 2.7
  light.target.position.set(0, 1, 7)
  const dome = new T.HemisphereLight(0xf0f5ff, 0xcf9877, 1.5)
  // Four lamps. On Bankside they hang on the quay, placed here by
  // Bankside's own numbers. A generated walk moves them where it likes.
  const lamps = [
    [-3.17, 2, 10.5],
    [-3.17, 2, 13.5],
    [3.25, 2.1, 9.65],
    [1.31, 1.6, -3.3],
  ].map(([x, y, z]) => {
    const l = new T.PointLight(0xff9c40, 1.25, 5, 1.62)
    const at = toWorld(x, z)
    l.position.set(at[0], y + frame.y, at[1])
    scene.add(l)
    return l
  })
  const rim = new T.DirectionalLight(0xffe8b7, 0)
  scene.add(rim)
  const across = vec(),
    above = vec(),
    forward = vec()
  const fill = new T.DirectionalLight(0xffe4c9, 0.53)
  fill.position.set(5, 6, 7)
  scene.add(light, light.target, dome, fill)
  scene.fog = new T.FogExp2(0xe6d7c2, 0.00455)
  const clouds = new T.TextureLoader().load(window.art?.['monsoon-clouds.webp'] || '/art/monsoon-clouds.webp')
  clouds.wrapS = T.RepeatWrapping
  const val = (value) => ({ value })
  const reflected = new T.WebGLRenderTarget(832, 480)
  const mirror = new T.PerspectiveCamera(), lastLens = new T.Matrix4()
  mirror.userData.mirror = true
  // A small picture of the sky and the ground for metal and glass to reflect.
  // It is painted again only when the sky has changed enough to show, and
  // left out in light quality. radiance.js keeps it from lighting anything else.
  let pmrem = null, envRT = null
  const envState = { dusk: -1, moon: -1, closed: -1, inside: -1 }
  const envU = {
    sky: val(new T.Color(0xbad8ff)),
    ground: val(new T.Color(0xe2bcaa)),
    horizon: val(new T.Color(0xd9dcd9)),
    sun: val(new T.Color(0xffe2b8)),
    sunDir: val(vec(0, 1, 0)),
    sunStrength: val(1),
  }
  const envScene = new T.Scene()
  envScene.add(
    new T.Mesh(
      new T.SphereGeometry(10, 16, 10),
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        uniforms: envU,
        vertexShader: 'varying vec3 dir;void main(){dir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec3 dir;
uniform vec3 sky,ground,horizon,sun,sunDir;
uniform float sunStrength;
void main(){
  vec3 d=normalize(dir);
  vec3 col=d.y>=0.?mix(horizon,sky,smoothstep(0.,.65,d.y)):mix(horizon,ground,smoothstep(0.,.45,-d.y));
  float g=max(0.,dot(d,sunDir));
  col+=sun*(pow(g,28.)*.75+pow(g,4.)*.18)*sunStrength;
  gl_FragColor=vec4(col,1.);
}`,
      }),
    ),
  )
  const clip = new T.Matrix4(), view = new T.Frustum()
  const waterBounds = new T.Box3(
    vec(frame.x - 4, thames - 0.1, westWater),
    vec(frame.x + 112, thames + 0.1, eastWater),
  )
  const lastEye = vec(), lastAngle = new T.Quaternion()
  let lastWater, reflectedAt = -Infinity
  // Where the shadow box stood when its map was last drawn, and whether
  // this frame is one that draws it.
  const shadowAt = vec(), shadowEye = vec(), beside = { position: null }
  let shadowTurn = false
  // The meshes that only cast (world/chunks.js) are hidden while the view
  // is gathered and shown again as the shadow map begins.
  const fit = light.shadow.updateMatrices
  light.shadow.updateMatrices = function (l) {
    casting(true)
    return fit.call(this, l)
  }
  // Whether any of the water came through to the picture. Houses hide the
  // river from most City streets, and its mirror is a second drawing of
  // the whole town. The graphics card counts the water's pixels as it
  // draws them, and the answer for a frame arrives a frame or two later.
  const gl = renderer.getContext()
  const sighting = { query: null, open: false, waiting: false, at: -Infinity, known: false, eye: null }
  function watch(mesh) {
    if (mesh.userData.sighted || !gl.createQuery) return
    mesh.userData.sighted = true
    // Drawn after the town, so that houses standing before the water have
    // already hidden it, both from the count and from the water's shader.
    if (!mesh.renderOrder) mesh.renderOrder = 1
    const before = mesh.onBeforeRender, after = mesh.onAfterRender
    mesh.onBeforeRender = function (r, s, camera) {
      before.apply(this, arguments)
      if (camera !== sighting.eye || sighting.open || sighting.waiting) return
      sighting.query ??= gl.createQuery()
      gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, sighting.query)
      sighting.open = true
    }
    mesh.onAfterRender = function () {
      if (sighting.open) {
        gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE)
        sighting.open = false
        sighting.waiting = true
      }
      after.apply(this, arguments)
    }
  }
  const u = {
    time: val(0),
    clouds: val(clouds),
    chop: val(ripples()),
    bands: val(bands),
    strokes: val(strokes),
    wakes: val(wakes),
    grade: val(0),
    storm: val(0),
    overcast: val(0),
    dusk: val(0),
    darkness: val(0),
    mandovi: val(0),
    sunDir: val(vec(0, 0, 0)),
    haze: val(scene.fog.color),
    reflectMatrix: val(new T.Matrix4()),
    reflection: val(reflected.texture),
    vessel: val(new T.Vector4()),
    speed: val(0),
    origin: val(vec(0, surface, -54)),
    level: val(thames),
    turn: val(new T.Matrix3()),
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(360, 40, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms: u,
      depthWrite: false,
      vertexShader: `varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
// Behind the farthest hill, however near the sphere itself.
gl_Position.z=${farPlane};}`,
      fragmentShader: skyFragment.replace(
        'gl_FragColor=vec4(col,1.);',
        `gl_FragColor=sRGBTransferEOTF(vec4(col,1.));
    #include <colorspace_fragment>`,
      ),
    }),
  )
  sky.renderOrder = 3
  const sea = new T.Mesh(
    new T.PlaneGeometry(720, 116, 180, 36).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      uniforms: u,
      vertexShader: vertex,
      fragmentShader: waterShader,
    }),
  )
  sea.position.copy(u.origin.value)
  // The reach: the water and the gulls over it, set down in the world.
  const reach = new T.Group()
  reach.position.set(frame.x, frame.y, frame.z)
  reach.rotation.y = frame.turn
  reach.add(sea)
  reach.updateMatrixWorld()
  u.turn.value.setFromMatrix4(reach.matrixWorld).transpose()
  scene.add(sky, reach)
  const fowl = birds(scene, u.sunDir.value)
  const flock = seabirds(reach, true, u.sunDir.value)
  const spray = drops(reach, u.time, u.darkness)
  const finish = finishingPass(renderer, light),
    shower = rain(scene),
    puffs = dust(scene)
  const quayPositions = lamps.map((l) => l.position.clone())
  const bounced = radiance(renderer, scene)
  const given = {
    sunDir: u.sunDir.value,
    sun: new T.Color(),
    sky: new T.Color(),
    haze: new T.Color(),
    wet: 0,
    hours: 0,
    share: 1,
    far: 1,
    lite: false,
    view: null,
    tint: 1,
    lampKey: '',
    lamps: () => shining,
  }
  // The lanterns and hearths near Will, nearest first, as [x, y, z, power].
  // The four real lamps light what is close to them. All of these light the
  // air and the walls about them through the stored light.
  const shining = []
  // When and where the lamps were last looked over.
  let lookedAt = Infinity
  const lookedFrom = new T.Vector3()
  const hung = new T.Matrix4()
  function lanternsNear(eye, district, power) {
    shining.length = 0
    if (power < 0.02) return ''
    const add = (x, y, z, w) => {
      const d = (x - eye.x) ** 2 + (z - eye.z) ** 2
      if (d < 85 ** 2) shining.push([x, y, z, w * power, d])
    }
    if (district) for (const l of district.light.lanterns || []) add(l.pos.x, l.pos.y, l.pos.z, l.power)
    else for (const q of quayPositions) add(q.x, q.y, q.z, 1.6)
    const doors = []
    for (const m of bounced.town.lanterns)
      for (let i = 0; i < m.count; i++) {
        m.getMatrixAt(i, hung)
        const e = hung.premultiply(m.matrixWorld).elements
        add(e[12], e[13], e[14], 1.7)
        doors.push([e[12], e[13], e[14], e[8], e[10], 1.7])
      }
    survey(eye, {
      fixtures: district ? (district.light.fixtures || []).map((l) => [l.pos.x, l.pos.y, l.pos.z, l.power]) : quayPositions.map((q) => [q.x, q.y, q.z, 1.6]),
      doors, windows: district?.light.windows || [], late: glow.value > 0.9,
    })
    shining.sort((a, b) => a[4] - b[4])
    shining.length = Math.min(shining.length, 24)
    let key = 0
    for (const [x, , z] of shining) key = (key + Math.round(x * 13 + z * 7)) | 0
    return shining.length + ':' + key
  }
  const gateLight = new T.Vector3()
  let mist = 0,
    shadeInside = 0
  let dusk = 0.12,
    moon = 0,
    previousDusk = 0
  const c1 = new T.Color(),
    c2 = new T.Color(),
    c3 = new T.Color()
  const hex = (h) => c3.setHex(h)
  const shade = (target, a, b, c) => target.setHex(a).lerp(c1.setHex(b), dusk).lerp(c2.setHex(c), moon)
  function draw(
    t,
    dt,
    cam,
    period,
    boat,
    speed,
    room,
    lightMode = false,
    district = null,
    weather = 0,
    entries,
  ) {
    let blend = 1 - Math.exp(-dt * 2.9)
    // period is a number, 0 to 2, or the sky the clock gives for the
    // hour: { dusk, moon } as skyAt() in src/world/clock.js describes.
    const aim = typeof period === 'object' ? period : { dusk: period === 1 ? 0.94 : period === 2 ? 0 : 0.12, moon: period === 2 ? 1 : 0 }
    dusk += (aim.dusk - dusk) * blend
    moon += (aim.moon - moon) * blend
    shadeInside += ((room ? 1 : 0) - shadeInside) * blend
    const cloud = weather === 1 ? 1 : weather === 2 ? 0.48 : 0
    mist += (cloud - mist) * blend
    wet.value += ((weather === 2 ? 1 : 0) - wet.value) * blend
    wind.value = t
    // Hanging signs swing more in mist and most in rain.
    breeze.value = Math.min(1, 0.3 + 0.35 * mist + 0.7 * wet.value)
    glow.value = Math.min(1, 0.83 * dusk + moon + 0.12 * mist)
    shower(t, room ? 0 : wet.value * (1 - 0.57 * moon), dusk, moon)
    puffs(t)
    u.storm.value = 0.22 * mist + 0.58 * wet.value
    const L = S.light
    const detail = shadowDetail()
    if (light.shadow.mapSize.x !== detail) {
      light.shadow.mapSize.setScalar(detail)
      light.shadow.map?.dispose()
      light.shadow.map = null
    }
    // How far the cloud has closed over: full in mist, and in steady rain.
    const closed = L.overcast * Math.min(1, mist + 0.6 * wet.value)
    u.overcast.value = closed
    indoors.value = shadeInside
    u.time.value = t
    u.dusk.value = dusk
    u.darkness.value = moon
    // London is the City and Bankside together: one sun, one river, one
    // air. `district` is null on Bankside and on the water.
    const london = !district || district.id === 'city'
    const lateral = london ? cam.position.x - country.midstream(cam.position.z) + midstream : cam.position.x
    const far = london ? country.openness(cam.position.x, cam.position.z) : 0
    const river = london && (riverInSight(lateral) || far > 0.6)
    reach.visible = london
    // In the westward views north is camera-right. Light London from the
    // southeast during the morning market, and from the west at sundown.
    const west = district?.recipe.north > 0
    if (district?.id === 'helen')
      u.sunDir.value
        .set(-0.36 - 0.66 * dusk, 0.87 - 0.58 * dusk - 0.36 * moon, 0.89 - 0.61 * dusk)
        .normalize()
    else if (london)
      // The moon stands south by west about as high as October's full moon
      // does at its height, so that it reaches down into the streets.
      u.sunDir.value.set(-0.363 + 0.052 * dusk - 0.2 * moon, 0.549 - 0.265 * dusk + 0.16 * moon, 0.885 - 1.8 * dusk - 1.33 * moon).normalize()
    else
      u.sunDir.value
        .set(west ? -0.82 + 0.32 * dusk : -0.74, 0.79 - 0.54 * dusk - 0.4 * moon, west ? -0.67 : 0.69 - 0.48 * dusk)
        .normalize()
    // Carry the same sun through each arch. North in Cheapside is +X,
    // while north in Bishopsgate is -Z, a quarter turn of the scene.
    if (district?.id === 'helen') {
      const f = T.MathUtils.smoothstep(-cam.position.x, 46, 57) *
        T.MathUtils.smoothstep(Math.abs(cam.position.z), 10, 34)
      if (cam.position.z > 0)
        gateLight.set(.885 - 1.8*dusk - 1.41*moon, .549 - .265*dusk - .29*moon, .363 - .052*dusk)
      else gateLight.set(-.74, .79 - .54*dusk - .4*moon, .69 - .48*dusk)
      u.sunDir.value.lerp(gateLight.normalize(), f).normalize()
    }
    inTheSky.copy(u.sunDir.value)
    // Keep the shadow grid stable in light space, including while Will turns.
    const target = light.target.position
    cam.getWorldDirection(forward)
    target.copy(cam.position).addScaledVector(forward, district ? 8 : 3)
    // From over the rooftops the shadows belong on the streets round Will,
    // far below the lens, and on more of them.
    const high = vantage.amount
    if (high > 0.02) target.set(vantage.x, 0, vantage.z)
    // Keep the upstairs casements in the same fine shadow grid as Will.
    const interior = !!room
    // About a small thing seen closely the grid is fine enough for the
    // shadow of a pin.
    const small = closeUp.r > 0
    const radius = small ? closeUp.r : interior ? 18 : 31 + Math.round(34 * high)
    if (small) target.set(closeUp.x, closeUp.y, closeUp.z)
    let moved = false
    if (light.shadow.camera.right !== radius) {
      moved = true
      light.shadow.normalBias = small ? 0.0012 : 0.016
      light.shadow.bias = small ? -0.000012 : -0.00019
      Object.assign(light.shadow.camera,{left:-radius,right:radius,bottom:-radius,top:radius})
      light.shadow.camera.updateProjectionMatrix()
    }
    if (!small) target.y = interior ? cam.position.y : 1.7 + heightAt(target.x, target.z)
    across.crossVectors(light.shadow.camera.up, u.sunDir.value).normalize()
    above.crossVectors(u.sunDir.value, across)
    const pitch = (2 * light.shadow.camera.right) / light.shadow.mapSize.x
    for (const axis of [across, above]) {
      const s = target.dot(axis)
      target.addScaledVector(axis, Math.round(s / pitch) * pitch - s)
    }
    light.position.copy(light.target.position).addScaledVector(u.sunDir.value, 67)
    // At a walk the shadow map is drawn afresh on every other frame. The
    // town stands still and a walker moves two centimetres in a sixtieth
    // of a second, so nothing shows, and half the casters' draw calls are
    // saved. At a run, on horseback or in a boat the shadow at Will's feet
    // would trail him by a hand's breadth on the held frames, so then it is
    // drawn every frame. A frame that has carried the box far, by a journey
    // or a door, draws it at once. The map keeps the matrix it was drawn
    // with, so a held map and its lookups always agree.
    shadowTurn = !shadowTurn
    const hurried = shadowEye.distanceToSquared(cam.position) > 0.045 ** 2
    shadowEye.copy(cam.position)
    const shadowDue = shadowTurn || moved || hurried || !light.shadow.map || shadowAt.distanceToSquared(target) > 9
    if (shadowDue) shadowAt.copy(target)
    // Looking down into a room, the lamps to light are those about Will.
    beside.position = vantage.beside || cam.position
    if (district) district.light(t, beside, lamps)
    else
      lamps.forEach((l, j) => {
        l.position.copy(quayPositions[j])
        l.distance = 5
        l.intensity = (0.72 + 3.1 * dusk + 8.2 * moon + 0.22 * Math.sin(t * 6 + j * 2.1)) * (1 + (L.lamps - 1) * glow.value)
      })
    for (const l of lamps) l.color.setHex(0xff9c40)
    entries?.light(t, beside, lamps, room)
    firelight(t, lamps)
    const town = london || district?.id === 'helen'
    // The haze is set for a walk at street level. Looking down through
    // the same air from the rooftops would hide the streets, most of all
    // in mist.
    scene.fog.density =
      ((town ? 0.0049 : 0.0072) * (1 - 0.5 * high) + mist * 0.022 * (1 - 0.75 * high) + wet.value * 0.002) *
      L.haze *
      (london ? londonHaze(lateral) : 1)
    shade(scene.fog.color, 0xd9dcd9, 0xd79b83, 0x354463)
    // Keep a little of the slate-blue sky in the distant city silhouette.
    if (london) {
      const riverAir = 1 - T.MathUtils.smoothstep(lateral, midstream, wharfEdge)
      scene.fog.color.lerp(hex(0x88a4be), 0.49 * riverAir * (1 - dusk) * (1 - moon))
      scene.fog.density *= 1 - 0.28 * riverAir * (1 - mist)
      // Out of the smoke one sees for a mile, on a clear day.
      const clear = 0.00074 * (1 + 0.5 * dusk) * L.haze + mist * 0.011 + wet.value * 0.0011
      scene.fog.density += (Math.min(scene.fog.density, clear) - scene.fog.density) * far
      // Hills go blue with distance.
      scene.fog.color.lerp(hex(0x93aac0), 0.62 * far * (1 - 0.8 * dusk) * (1 - moon) * (1 - mist))
    }
    scene.fog.color.lerp(hex(moon > 0.5 ? 0x394767 : 0xd8d8ce), mist * 0.47)
    scene.fog.color.lerp(hex(moon > 0.5 ? 0x334161 : 0x8091a8), wet.value * 0.7)
    // Hills a mile off are drawn wherever the country can be seen.
    const depth = london ? country.regard(cam, scene.fog.color, cam.position.y - heightAt(cam.position.x, cam.position.z), t) : 410
    // In steps, so that it is not set afresh at every pace.
    if (cam.far !== depth && (depth === 410 || depth === 2700 || Math.abs(cam.far - depth) > 40)) {
      cam.far = depth
      cam.updateProjectionMatrix()
    }
    shade(light.color, 0xffe2b8, 0xffa669, 0xa4c9ff)
    shade(dome.color, 0xbad8ff, 0xa4b8e5, 0x5273b0)
    shade(dome.groundColor, 0xe2bcaa, 0xc38b77, 0x434a60)
    shade(fill.color, 0xf1e6d5, 0xffcbaf, 0x9caee2)
    // Under a closed sky little light comes straight from the sun. It
    // arrives from the whole sky, so shadows are faint and wide. On a dark
    // night the sky gives less, and lanterns carry the street.
    const night = 1 - L.nightDark * moon * 0.66
    light.intensity =
      (3.92 - 0.85 * dusk - 2.3 * moon) * (1 - mist * 0.42 - wet.value * 0.52) * L.sun * (1 - 0.62 * closed) * (1 - 0.55 * L.nightDark * moon)
    light.shadow.radius = Math.min(3.8, L.shadowSoftness * (1 + 0.8 * closed))
    dome.intensity =
      (1.57 - 0.12 * dusk - 0.36 * moon + mist * 0.3 + 0.42 * closed * (1 - moon)) * (1 - 0.22 * shadeInside) * L.sky * night
    fill.intensity = (0.375 - 0.05 * dusk - 0.22 * moon) * (1 - 0.4 * shadeInside) * L.sky * night * (1 - 0.5 * closed)
    // Broad sky bounce on the faces turned away from the sun.
    rim.position.set(2.7, 3.8, -6.8)
    shade(rim.color, 0xb8defa, 0xffc298, 0x89baff)
    rim.intensity =
      (0.86 - 0.28 * dusk - 0.68 * moon) * (1 - 0.83 * shadeInside - 0.13 * wet.value) * L.sky * night * (1 - 0.55 * closed)
    if (lightMode) {
      if (scene.environment) scene.environment = null
    } else {
      const envDelta =
        Math.abs(dusk - envState.dusk) +
        Math.abs(moon - envState.moon) +
        Math.abs(closed - envState.closed) +
        Math.abs(shadeInside - envState.inside)
      if (!envRT || envDelta > 0.14) {
        pmrem ??= new T.PMREMGenerator(renderer)
        envU.sky.value.copy(dome.color)
        envU.ground.value.copy(dome.groundColor)
        envU.horizon.value.copy(scene.fog.color)
        envU.sun.value.copy(light.color)
        envU.sunDir.value.copy(u.sunDir.value)
        envU.sunStrength.value = (1 - 0.7 * closed) * (1 - 0.55 * moon) * (1 - 0.65 * shadeInside)
        const auto = renderer.shadowMap.autoUpdate
        renderer.shadowMap.autoUpdate = false
        const prev = envRT
        try {
          envRT = pmrem.fromScene(envScene, 0.04)
        } finally {
          renderer.shadowMap.autoUpdate = auto
        }
        prev?.dispose()
        envState.dusk = dusk
        envState.moon = moon
        envState.closed = closed
        envState.inside = shadeInside
      }
      scene.environment = envRT.texture
      scene.environmentIntensity = 0.45 * (1 - 0.5 * shadeInside) * (1 - 0.55 * moon) * L.sky
    }
    given.sun.copy(light.color).multiplyScalar(light.intensity)
    given.sky.copy(dome.color).multiplyScalar(dome.intensity)
    given.haze.copy(scene.fog.color)
    given.wet = wet.value
    given.hours = glow.value
    given.share = 1 - shadeInside
    given.lite = lightMode
    given.view = cam.matrixWorldInverse
    given.tint = (1 - 0.55 * moon) * (1 - 0.6 * mist) * (1 - 0.75 * wet.value) * (1 - 0.6 * closed)
    if (t < lookedAt || t - lookedAt > 0.33 || lookedFrom.distanceToSquared(cam.position) > 16) {
      lookedAt = t
      lookedFrom.copy(cam.position)
      given.lampKey = lanternsNear(beside.position, district, (0.12 + 0.88 * glow.value) * 2.9 * L.lamps * (1 - 0.6 * shadeInside))
    }
    // Lanterns come up as the light goes. Indoors the room has lights of
    // its own.
    const kindled = T.MathUtils.smoothstep(glow.value, 0.25, 0.95) * (1 - shadeInside)
    kindle(t, cam.position, forward, kindled * 1.9 * L.lamps * (0.6 + 0.4 * L.pools), kindled * 1.2 * L.windows)
    bounced.update(beside.position, given)
    bounced.shine(true)
    u.vessel.value.set(boat.position.x, boat.position.z, Math.sin(boat.rotation.y), Math.cos(boat.rotation.y))
    u.speed.value = speed
    sky.position.copy(cam.position)
    fowl.update(cam)
    if (river) flock(t, moon, wet.value)
    spray.visible = river && (speed > 0.01 || strokes.some((mark) => t >= mark.z && t - mark.z < 0.6))
    // getWorldDirection above has already updated the camera matrices.
    const d = forward
    const pond = district?.water
    // The river mirrors the sky and both shores. The mirror is drawn only
    // while water can be in the picture: always from over the water, from
    // Bankside unless the camera is up the lane with its back to the river,
    // and from the City while it does not look north. d.x is how far the
    // camera looks north.
    const cx = lateral
    const south = cx < frame.x - 4,
      north = cx > wharfEdge + 3
    if (river || pond) {
      clip.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
      view.setFromProjectionMatrix(clip)
    }
    // Keep a constant number of waves along the extended reach. Move by
    // whole rows of vertices, retaining the phase of the swell and wakes
    // in survey metres so that a swimmer never sees a jump at the seam.
    if (river) {
      const centre = 48 * Math.round((cam.position.z - frame.z) / 48)
      if (centre !== sea.position.x) {
        u.origin.value.x = sea.position.x = centre
        sea.updateMatrixWorld()
        bend(sea, centre, waterBounds)
      }
    }
    const inView = river && view.intersectsBox(waterBounds)
    sea.visible = inView
    if (pond) pond.pond.updateWorldMatrix(true, false)
    const visible = pond ? !room && view.intersectsObject(pond.pond) :
      sea.visible && (!room || (south && d.x > 0.3)) && (south ? d.x > -0.5 : !north || d.x < 0.6)
    // A reflection is projected from the camera that took it. Let the
    // water ripple at full rate over the last view between updates.
    // Reproject immediately on a turn, zoom, jump or change of water.
    const surfaceMesh = pond?.pond || sea
    const distant = room || cx < frame.x - 11 || cx > wharfEdge + 16
    const interval = Math.max(pond || distant ? 1 / 20 : 1 / 30, lightMode ? dt * 1.9 : 0)
    const changed = lastWater !== surfaceMesh || t < reflectedAt ||
      lastEye.distanceToSquared(cam.position) > 0.12 ** 2 ||
      Math.abs(lastAngle.dot(cam.quaternion)) < 0.9999 ||
      !cam.projectionMatrix.equals(lastLens) ||
      Math.abs(dusk - previousDusk) > 0.03
    watch(surfaceMesh)
    sighting.eye = cam
    if (sighting.waiting && gl.getQueryParameter(sighting.query, gl.QUERY_RESULT_AVAILABLE)) {
      if (gl.getQueryParameter(sighting.query, gl.QUERY_RESULT)) sighting.at = t
      sighting.waiting = false
      sighting.known = true
    }
    // While the water is hidden its mirror is kept only loosely up to
    // date, twice a second, so the first glimpse round a corner is not of
    // a view taken long ago. Once it shows, the next frame takes it afresh.
    const shown = !sighting.known || t < sighting.at || t - sighting.at < 0.3
    const refresh = visible && (shown ? changed || t - reflectedAt + 0.0001 >= interval
      : lastWater !== surfaceMesh || t < reflectedAt || t - reflectedAt >= 0.5)
    if (refresh) {
      lastWater = surfaceMesh
      reflectedAt = t
      previousDusk = dusk
      lastEye.copy(cam.position)
      lastAngle.copy(cam.quaternion)
      lastLens.copy(cam.projectionMatrix)
      mirror.copy(cam, false)
      // In London the water shows what stands along it. Fields a mile off
      // are mirrored only out among them.
      if (far < 0.3 && mirror.far > 410) {
        mirror.far = 410
        mirror.updateProjectionMatrix()
      }
      mirror.position.y = 2 * (pond ? 0.008 : thames) - cam.position.y
      d.y *= -1
      mirror.lookAt(d.add(mirror.position))
      mirror.updateMatrixWorld()
      u.reflectMatrix.value.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
      clipBelow(mirror, (pond ? 0.008 : thames) - 0.03)
      if (pond) {
        pond.reflection.value = reflected.texture
        pond.project.value.copy(u.reflectMatrix.value)
        pond.pond.visible = false
      }
      sea.visible = false
      // The mirror leaves the shadow map to the view, unless there is none.
      renderer.shadowMap.autoUpdate = !light.shadow.map
      renderer.setRenderTarget(reflected)
      casting(false)
      renderer.render(scene, mirror)
      renderer.setRenderTarget(null)
      sea.visible = inView
      if (pond) pond.pond.visible = true
    }
    const air = (1 - moon) * (1 + 0.24 * dusk + 0.36 * mist) * (1 - 0.88 * wet.value)
    const paved = district?.id === 'helen' || london
    // The mirror has already updated the world matrices for this frame.
    // Only the camera changes between it and the player's view.
    const update = scene.matrixWorldAutoUpdate
    if (refresh) scene.matrixWorldAutoUpdate = false
    renderer.shadowMap.autoUpdate = false
    renderer.shadowMap.needsUpdate = shadowDue
    casting(false)
    try {
      finish(scene, cam, room ? 1.05 : 0.94, air * (1 - 0.8 * high), lightMode, paved && !room,
        (!lightMode && entries?.field(cam)) || district?.house?.light, glow.value, moon * L.nightDark, wet.value, t,
        u.chop.value, (1 - shadeInside) * (1 - closed) * (1 - moon) * (1 - 0.67 * dusk) * Math.min(1, L.sun) * (1 - 0.8 * far))
    } finally {
      scene.matrixWorldAutoUpdate = update
      bounced.shine(false)
      // Other views on this renderer keep their own shadows up to date.
      renderer.shadowMap.autoUpdate = true
      casting(true)
    }
  }
  // Take nothing as drawn already: the mirror in the river, the shadows, the
  // stored light and the eye's own setting. For the rehearsal in game/warm.js.
  draw.scrap = finish.scrap
  draw.afresh = () => {
    reflectedAt = -Infinity
    lastWater = null
    shadowAt.set(1e9, 0, 0)
    envState.dusk = -1
    sighting.known = sighting.waiting = sighting.open = false
    bounced.afresh()
    finish.afresh()
  }
  return draw
}
