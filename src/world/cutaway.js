// A room seen from outside its own walls. The camera may stand beyond a wall
// of the room Will is in. Whatever lies on its side of that wall is then left
// out, a soft gap opens in any press or bed hanging between it and Will, and
// what lies past the room is dark.
//
// Every built-in material reads this through three's own clipping code, which
// is altered here once, as the file loads. The place of a point is worked out
// from the pixel, so nothing more has to be passed between the shaders, and
// out of doors the whole of it is one test that fails. It holds only for the
// player's own view: the shadows, the river's mirror and the small pictures
// on the screen see the walls as they are (`during`).
import * as T from 'three'

const val = (value) => ({ value })
const away = () => new T.Vector4(0, 0, 0, 1)
export const cutaway = {
  // Turns a pixel into a direction: scale in xy, offset in zw.
  roomLens: val(new T.Vector4()),
  // Up to three walls passed, as planes in the camera's space.
  roomCutA: val(away()),
  roomCutB: val(away()),
  roomCutC: val(away()),
  // The way to Will and how far off he is, and the height above his floor.
  roomSight: val(new T.Vector4(0, 0, -1, 0)),
  roomRise: val(new T.Vector4()),
  // Turns the camera's space into the room's own: its inner faces lie at 1
  // and -1 on each axis.
  roomFrame: val(new T.Matrix4()),
  // How far the walls have gone, and how far the gap has opened, 0 to 1.
  roomShare: val(new T.Vector2()),
}
const planes = [cutaway.roomCutA, cutaway.roomCutB, cutaway.roomCutC]

const reading = `
uniform vec4 roomLens, roomCutA, roomCutB, roomCutC, roomSight, roomRise;
uniform mat4 roomFrame;
uniform vec2 roomShare;
`
const testing = `
#if NUM_CLIPPING_PLANES > 0
if(roomShare.x>0.){
  vec4 roomAt=vec4(vec3(gl_FragCoord.xy*roomLens.xy+roomLens.zw,-1.)/gl_FragCoord.w,1.);
  float roomGrain=fract(52.982919*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
#ifdef KEPT_WHOLE
  // Someone with his back to the wall stands partly within it.
  const float roomSpare=-.34;
#else
  const float roomSpare=0.;
#endif
  if(roomGrain<roomShare.x&&min(min(dot(roomCutA,roomAt),dot(roomCutB,roomAt)),dot(roomCutC,roomAt))<roomSpare) discard;
#ifndef KEPT_WHOLE
  // The gap is a clear way from the camera to Will. It is wide near the
  // camera, where a beam or a bed's hangings would fill the picture, and
  // closes in to his own width. It starts at the height of his belt, so a
  // table in front of him stays as it is, and the walls of the room are
  // opened no wider than he is.
  float along=dot(roomAt.xyz,roomSight.xyz);
  if(roomShare.y>0.&&along<roomSight.w-.42){
    vec3 off=roomAt.xyz-roomSight.xyz*along;
    float rise=dot(off,roomRise.xyz);
    float way=max(along,.05)/roomSight.w;
    vec3 stands=abs((roomFrame*roomAt).xyz);
    if(max(stands.x,max(stands.y,stands.z))<1.) way=mix(1.3,way,smoothstep(.3,.78,way));
    float reach=length(vec2(length(off-roomRise.xyz*rise)*1.75,rise))/way;
    float gap=(1.-smoothstep(.72,1.18,reach))*smoothstep(.92,1.14,dot(roomRise,roomAt));
    if(roomGrain<gap*roomShare.y) discard;
  }
#endif
}
#endif
`
const chunk = T.ShaderChunk
if (!chunk.clipping_planes_pars_fragment.includes('roomLens')) {
  chunk.clipping_planes_pars_fragment += reading
  chunk.clipping_planes_fragment += testing
}

// What lies past the room. The room is a box, and a line of sight that never
// enters it ends in the dark. The first drawing also fills the depth of those
// pixels, so that the town behind them is not worked out for nothing. The
// second, drawn last, softens the edge.
const dark = {
  roomLens: cutaway.roomLens,
  roomCutA: cutaway.roomCutA,
  roomCutB: cutaway.roomCutB,
  roomCutC: cutaway.roomCutC,
  turn: val(new T.Matrix3()),
  stand: val(new T.Vector3()),
  low: val(new T.Vector3()),
  high: val(new T.Vector3()),
  share: val(0),
  edge: val(10),
}
function shade(soft) {
  return new T.ShaderMaterial({
    name: soft ? 'Edge of the room' : 'Beyond the room',
    uniforms: dark,
    transparent: soft,
    // The card writes no depth where it tests none, so let every pixel pass.
    depthFunc: T.AlwaysDepth,
    depthWrite: !soft,
    vertexShader: 'void main(){gl_Position=vec4(position.xy,-.9,1.);}',
    fragmentShader: `uniform vec4 roomLens,roomCutA,roomCutB,roomCutC;uniform mat3 turn;uniform vec3 stand,low,high;uniform float share,edge;
// Where a line of sight comes in through a wall that has gone.
float enters(vec4 wall,vec3 look){
  if(wall.w>=0.) return 0.;
  float turned=dot(wall.xyz,look);
  return turned>1e-5?-wall.w/turned:1e5;
}
void main(){
  vec3 look=vec3(gl_FragCoord.xy*roomLens.xy+roomLens.zw,-1.);
  vec3 ray=turn*look;
  ray+=vec3(1e-6)*(1.-step(1e-6,abs(ray)));
  vec3 a=(low-stand)/ray,b=(high-stand)/ray,n=min(a,b),f=max(a,b);
  float span=min(f.x,min(f.y,f.z))-max(max(0.,max(n.x,max(n.y,n.z))),max(enters(roomCutA,look),max(enters(roomCutB,look),enters(roomCutC,look))));
  ${soft ? `float d=span/max(fwidth(span),1e-5);
  float k=span<=0.?1.:1.-smoothstep(0.,edge,d);
  if(k<=0.) discard;
  gl_FragColor=vec4(.0030,.0021,.0018,k*share);` : `if(span>0.) discard;
  gl_FragColor=vec4(.0030,.0021,.0018,1.);`}
  #include <colorspace_fragment>
}`,
  })
}
const sheet = new T.BufferGeometry()
sheet.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
const [hard, soft] = [false, true].map((soft) => {
  const m = new T.Mesh(sheet, shade(soft))
  m.name = m.material.name
  m.frustumCulled = false
  m.renderOrder = soft ? 1e5 : -1e5
  m.visible = false
  return m
})

// What the camera asks for this frame. `sides` are the inner faces passed, as
// { x, y, z, w } in world numbers, positive on the room's own side.
const now = { on: false, sides: [], share: 0, gap: 0, will: new T.Vector3(), floor: 0, box: null }
export function open(next) {
  Object.assign(now, next, { on: true })
}
// The walls left out, for the checks.
export const sidesNow = () => (now.on && now.share > 0.5 ? now.sides : [])
export const shut = () => void (now.on = false)
// Whether a point of the world has been left out of the picture.
export const leftOut = (x, y, z) =>
  now.on && now.share > 0.5 && now.sides.some((p) => p.x * x + p.y * y + p.z * z + p.w < 0)

const plane = new T.Plane(), aim = new T.Vector3(), axes = new T.Matrix4()
const span = new T.Vector3(), middle = new T.Vector3(), shrink = new T.Matrix4()
// A single far-off plane activates NUM_CLIPPING_PLANES > 0 only while a room
// cutaway is active, keeping discard out of every outdoor, shadow and mirror
// shader so hardware early-Z stays enabled.
const activeClip = [new T.Plane(new T.Vector3(0, 1, 0), 1e6)]
// Draw the player's own view, with the walls he is looking through left out.
export function during(renderer, scene, camera, paint) {
  if (!now.on || !(now.share > 0 || now.gap > 0)) return paint()
  if (hard.parent !== scene) scene.add(hard, soft)
  camera.updateMatrixWorld()
  const view = camera.matrixWorldInverse, P = camera.projectionMatrix.elements
  const target = renderer.getRenderTarget()
  const size = target ? aim.set(target.width, target.height, 0) : renderer.getDrawingBufferSize(aim)
  cutaway.roomLens.value.set(2 / (size.x * P[0]), 2 / (size.y * P[5]), (P[8] - 1) / P[0], (P[9] - 1) / P[5])
  dark.edge.value = Math.max(3, size.y * 0.011)
  planes.forEach(({ value }, i) => {
    const p = now.sides[i]
    if (!p) return void value.set(0, 0, 0, 1)
    plane.normal.set(p.x, p.y, p.z)
    plane.constant = p.w
    plane.applyMatrix4(view)
    value.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant)
  })
  aim.copy(now.will).applyMatrix4(view)
  const far = aim.length()
  aim.divideScalar(far)
  cutaway.roomSight.value.set(aim.x, aim.y, aim.z, far)
  plane.normal.set(0, 1, 0)
  plane.constant = -now.floor
  plane.applyMatrix4(view)
  cutaway.roomRise.value.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant)
  // The gap needs the first test to pass, so the walls keep a trace of a share.
  cutaway.roomShare.value.set(Math.max(1e-4, now.share), now.gap)
  const s = now.box
  // From the camera's axes to the room's: along u, up, along v.
  axes.set(s.u[0], 0, s.u[1], 0, 0, 1, 0, 0, s.v[0], 0, s.v[1], 0, 0, 0, 0, 1).multiply(camera.matrixWorld)
  aim.setFromMatrixPosition(camera.matrixWorld)
  const dx = aim.x - s.o[0], dz = aim.z - s.o[1]
  aim.set(dx * s.u[0] + dz * s.u[1], aim.y, dx * s.v[0] + dz * s.v[1])
  const { stand, low, high } = dark
  stand.value.copy(aim)
  low.value.set(s.left, s.floor, s.back)
  high.value.set(s.right, s.top, s.front)
  span.subVectors(high.value, low.value).multiplyScalar(0.5)
  middle.addVectors(high.value, low.value).multiplyScalar(0.5)
  cutaway.roomFrame.value.copy(axes).setPosition(aim.sub(middle)).premultiply(shrink.makeScale(1 / span.x, 1 / span.y, 1 / span.z))
  if (now.sides.length) {
    dark.turn.value.setFromMatrix4(axes)
    dark.share.value = now.share
    soft.visible = now.share > 0.002
    hard.visible = now.share > 0.998
  }
  const prevClip = renderer.clippingPlanes
  if (prevClip !== undefined) renderer.clippingPlanes = activeClip
  try {
    paint()
  } finally {
    if (prevClip !== undefined) renderer.clippingPlanes = prevClip
    cutaway.roomShare.value.set(0, 0)
    hard.visible = soft.visible = false
  }
}
