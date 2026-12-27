// Light that has already touched something. The sun's own shadow map covers
// sixty metres round Will. This file adds what lies past it and what the
// town does to the light in between:
//
//   the far shadow   a second view from the sun, 290 metres across, of the
//                    houses only. It is drawn again, a strip a frame, when
//                    Will has walked fourteen metres, the sun has moved or
//                    a house near by has come or gone.
//   the land         the same houses seen from straight above, as heights.
//   the air          a box of cells 1.5 m apart round Will, 192 metres by
//                    30 by 192. Each cell knows how much of the sky it can
//                    see and from which side, and how much light reaches it
//                    from lit walls and paving, in what colour and from
//                    which side. Half a level of the box is worked out a
//                    frame, and only while something has changed.
//
// Every lit material in the game reads these through three's own lighting
// code, which is altered here once, as the file loads. Sky light is then cut
// off by the houses, sunlit plaster warms the wall across the street, and an
// alley is dark. A view that does not ask for it (`shine`) is lit as before.
import * as T from 'three'
import { heightAt } from './ground.js'
import { lamplight, lampShading } from './lanterns.js'
import { cutaway } from './cutaway.js'

const CELL = 1.5, WIDE = 128, HIGH = 20
const SPAN = CELL * WIDE, RISE = CELL * HIGH
// Half the width of the far shadow map and of the land, in metres.
const FAR = 144
const LAND = 512, GROUND = 64
const LAMPS = 24
const box = `vec3(${(1 / SPAN).toFixed(8)},${(1 / RISE).toFixed(8)},${(1 / SPAN).toFixed(8)})`

// What the materials read. The objects are shared, never copied, so one
// change here reaches every material.
const val = (value) => ({ value })
// Stands in for the far shadow until one is drawn, and for good on the light
// setting, which has none. The card refuses every draw whose shader names a
// shadow map and finds none there, even where the shader never reads it.
const noShadow = new T.DepthTexture(1, 1)
noShadow.compareFunction = T.LessEqualCompare
noShadow.needsUpdate = true
// A thing Will is looking at closely: where it is, and half the width of the
// sun's shadow map about it, 0 when there is none (src/ideas/item.js). The
// photographed surfaces then show a finer grain than their pictures hold.
export const closeUp = { x: 0, y: 0, z: 0, r: 0 }
export const air = {
  closely: val(0),
  // xyz: the centre of the box. w: how strongly it is felt, 0 for off.
  airBox: val(new T.Vector4(0, 0, 0, 0)),
  airSky: val(null),
  airGlow: val(null),
  airWay: val(null),
  farSun: val(noShadow),
  farMatrix: val(new T.Matrix4()),
  // The way to the sun or moon, seen from the camera, and how far it
  // colours the haze.
  airSun: val(new T.Vector4(0, 0, 0, 0)),
  // x: how strongly the far shadow is felt. y: one texel. z: its softness.
  farGrain: val(new T.Vector3(0, 1 / 2048, 1.4)),
  // The lanterns and lit windows nearest Will (lanterns.js).
  ...lamplight,
  // The walls the camera looks through indoors (cutaway.js).
  ...cutaway,
}

// Read the box at a point. `sky` is the share of the open sky that lights a
// surface facing n, `bounce` the light from walls and ground, `toward` the
// sky's own direction, for lights that stand for a part of it.
const reading = `
uniform vec4 airBox;
uniform highp sampler3D airSky, airGlow, airWay;
uniform highp sampler2DShadow farSun;
uniform mat4 farMatrix;
uniform vec3 farGrain;
vec3 airCell(vec3 p){
  p.y=clamp(p.y,airBox.y-${(RISE / 2 - CELL * 0.5).toFixed(3)},airBox.y+${(RISE / 2 - CELL * 0.5).toFixed(3)});
  // Levels are stacked along the texture's third axis.
  return (p*${box}).xzy;
}
float airShare(vec3 p){
  vec2 d=abs(p.xz-airBox.xz);
  return airBox.w*(1.-smoothstep(${(SPAN / 2 - 20).toFixed(1)},${(SPAN / 2 - 5).toFixed(1)},max(d.x,d.y)));
}
float airShadow(float near,vec4 at,vec3 p,vec3 n){
  if(farGrain.x<=0.) return near;
  vec2 e=abs(at.xy/at.w-.5);
  float past=smoothstep(.452,.494,max(e.x,e.y));
  if(past<=0.) return near;
  vec3 q=(farMatrix*vec4(p+n*.14,1.)).xyz;
  vec2 f=abs(q.xy-.5);
  float rim=1.-smoothstep(.46,.496,max(f.x,f.y));
  if(rim<=0.) return mix(near,1.,past);
  vec2 a=vec2(.44,.9)*farGrain.y*farGrain.z, b=vec2(-a.y,a.x);
  float s=.25*(texture(farSun,vec3(q.xy+a,q.z))+texture(farSun,vec3(q.xy-a,q.z))+
    texture(farSun,vec3(q.xy+b*.55,q.z))+texture(farSun,vec3(q.xy-b*.55,q.z)));
  return mix(near,mix(1.,s,rim*farGrain.x),past);
}
// Whether the houses leave a point in the sun, without the shadow a figure
// casts on itself.
float airSunny(vec3 p){
  if(farGrain.x<=0.) return 1.;
  vec3 q=(farMatrix*vec4(p,1.)).xyz;
  vec2 f=abs(q.xy-.5);
  return mix(1.,texture(farSun,q),farGrain.x*(1.-smoothstep(.46,.496,max(f.x,f.y))));
}

#ifndef NO_LAMPS
` + lampShading + '#endif\n'

// Alter three's lighting code. The loops keep their marks, which three
// unrolls before the shader is compiled.
function alter() {
  const chunk = T.ShaderChunk
  if (chunk.lights_pars_begin.includes('airBox')) return
  const swap = (name, from, to) => {
    if (!chunk[name].includes(from)) throw new Error('three has changed its ' + name)
    chunk[name] = chunk[name].replace(from, to)
  }
  chunk.lights_pars_begin = reading + chunk.lights_pars_begin
  // Three turns its five shadow samples afresh at each pixel, which reads as
  // dots or a crosshatch on sunlit walls. These nine stand still. Their places
  // and weights are chosen from where the point falls in its texel, so that
  // the card's own blending makes one even slope of them, five texels wide,
  // with no pattern on the screen (Ignacio Castano's filter for The Witness).
  // The softness stretches the grid; 2.5 is its natural size.
  const sampling = chunk.shadowmap_pars_fragment
  const from = sampling.indexOf('vec2 texelSize = vec2( 1.0 ) / shadowMapSize;'), end = ') * 0.2;'
  const to = sampling.indexOf(end, from) + end.length
  if (from < 0 || to < end.length || to - from > 1600) throw new Error('three has changed its shadow filter')
  chunk.shadowmap_pars_fragment = sampling.slice(0, from) + `
				vec2 grain = shadowMapSize * 2.5 / max( shadowRadius, .5 );
				vec2 place = shadowCoord.xy * grain, base = floor( place + .5 );
				vec2 s = place + .5 - base;
				base -= .5;
				vec2 w0 = 4. - 3. * s, w2 = 1. + 3. * s;
				vec2 p0 = ( base + ( 3. - 2. * s ) / w0 - 2. ) / grain;
				vec2 p1 = ( base + ( 3. + s ) / 7. ) / grain;
				vec2 p2 = ( base + s / w2 + 2. ) / grain;
				float z = shadowCoord.z;
				// The middle and the four corners settle it wherever they agree, which
				// is nearly everywhere. Only the edge of a shadow needs the other four.
				vec4 far = vec4(
					texture( shadowMap, vec3( p0.x, p0.y, z ) ), texture( shadowMap, vec3( p2.x, p0.y, z ) ),
					texture( shadowMap, vec3( p0.x, p2.y, z ) ), texture( shadowMap, vec3( p2.x, p2.y, z ) ) );
				float heart = texture( shadowMap, vec3( p1.x, p1.y, z ) );
				shadow = heart;
				if ( dot( abs( far - heart ), vec4( 1. ) ) > .001 || heart * ( 1. - heart ) > .001 ) shadow = (
					dot( far, vec4( w0.x * w0.y, w2.x * w0.y, w0.x * w2.y, w2.x * w2.y ) ) + 49. * heart +
					7. * ( w0.y * texture( shadowMap, vec3( p1.x, p0.y, z ) ) + w2.y * texture( shadowMap, vec3( p1.x, p2.y, z ) ) +
						w0.x * texture( shadowMap, vec3( p0.x, p1.y, z ) ) + w2.x * texture( shadowMap, vec3( p2.x, p1.y, z ) ) )
				) / 144.;` + sampling.slice(to)
  swap('lights_fragment_begin', 'IncidentLight directLight;', `IncidentLight directLight;
vec3 airAt=cameraPosition-vViewPosition*mat3(viewMatrix);
// The wall's own face, and that face with half its painted relief. A relief
// map can tilt a normal a long way, and must not move the place we look.
vec3 airFace=nonPerturbedNormal*mat3(viewMatrix);
vec3 airNormal=normalize(airFace+geometryNormal*mat3(viewMatrix));
float airFelt=airBox.w>0. ? airShare(airAt) : 0.;
vec4 airOpen=vec4(0.,.25,0.,.2);
vec3 airBounce=vec3(0.);
// The sun as it reaches this point, whichever way the surface faces. Skin,
// hair and the nap of cloth need it for light that wraps or glances.
vec3 airDirect=vec3(0.);
if(airFelt>0.){
  vec3 q=airCell(airAt+airFace*${(CELL * 0.62).toFixed(3)});
  airOpen=texture(airSky,q);
  airOpen.xyz=airOpen.xyz*2.-1.;
  vec3 glow=texture(airGlow,q).rgb;
  vec3 way=texture(airWay,q).xyz*2.-1.;
  airBounce=1.4*glow*max(0.,1.+1.8*dot(way,airNormal));
}
`)
  swap(
    'lights_fragment_begin',
    'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;',
    'directLight.color *= ( directLight.visible && receiveShadow ) ? airShadow( getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ), vDirectionalShadowCoord[ i ], airAt, airFace ) : 1.0;\n\t\tairDirect=directLight.color;',
  )
  // As with the lanterns (lanterns.js), a flame is not a point. Without this
  // the shelf or shutter beside a candle burns out white.
  swap(
    'lights_pars_begin',
    'float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );',
    'float distanceFalloff = 1.16 / ( pow( lightDistance, decayExponent ) + .42 );',
  )
  // The four movable lights are for rooms. In the street and by day most of
  // them are out, and one that is out is passed over.
  swap(
    'lights_fragment_begin',
    'getPointLightInfo( pointLight, geometryPosition, directLight );',
    'if(pointLight.color.r>.0005){\n\t\tgetPointLightInfo( pointLight, geometryPosition, directLight );',
  )
  const call = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );'
  swap('lights_fragment_begin', call, call + '\n\t\t}')
  // The lanterns and the lit windows of the street, the nearest eight.
  chunk.lights_fragment_begin += `
#if defined( RE_Direct ) && ! defined( NO_LAMPS )
if(lampSum.x>0.) reflectedLight.directDiffuse+=lampsOn(airAt+airFace*.012,geometryNormal*mat3(viewMatrix))*diffuseColor.rgb;
#endif
`
  // The two directional lights without shadows stand for parts of the sky.
  swap(
    'lights_fragment_begin',
    'getDirectionalLightInfo( directionalLight, directLight );',
    `getDirectionalLightInfo( directionalLight, directLight );
		#if ( UNROLLED_LOOP_INDEX == 0 )
		airDirect=directLight.color;
		#else
		if(airFelt>0.) directLight.color*=mix(1.,.8*clamp(airOpen.w+3.*dot(airOpen.xyz,directLight.direction*mat3(viewMatrix)),0.,1.),airFelt);
		#endif`,
  )
  swap(
    'lights_fragment_begin',
    'irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );',
    `{
				vec3 dome=getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
				if(airFelt>0.) dome=mix(dome,hemisphereLights[ i ].skyColor*1.12*max(0.,airOpen.w+2.*dot(airOpen.xyz,airNormal))+airBounce,airFelt);
				irradiance += dome;
			}`,
  )
  // The small picture of the sky in river.js is for shine on metal and glass.
  // The dome above already lights cloth and skin from the sky, less what the
  // houses hide. Lit by both, people stand out pale against the paving. The
  // shine is cut off by the houses as well.
  swap('lights_fragment_maps', 'iblIrradiance += getIBLIrradiance( geometryNormal );', '')
  swap(
    'lights_fragment_maps',
    'radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );',
    `radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
		if(airFelt>0.) radiance*=mix(1.,clamp(airOpen.w+2.*dot(airOpen.xyz,airNormal),0.,1.),airFelt);`,
  )
  // Haze lit from behind is bright and warm, and with the sun at Will's back
  // it is cooler and thinner. Every material with fog takes this up.
  chunk.fog_pars_vertex = chunk.fog_pars_vertex.replace('varying float vFogDepth;', 'varying float vFogDepth;\n\tvarying vec3 vFogRay;')
  chunk.fog_vertex = chunk.fog_vertex.replace('vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z;\n\tvFogRay = mvPosition.xyz;')
  chunk.fog_pars_fragment = chunk.fog_pars_fragment.replace('varying float vFogDepth;', 'varying float vFogDepth;\n\tvarying vec3 vFogRay;\n\tuniform vec4 airSun;')
  // Smoke and vapour lie low. A line of sight that climbs to a steeple leaves
  // most of them behind, so a tower stands clear over a hazy street.
  swap(
    'fog_fragment',
    'float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );',
    `float climb = max( 0.0, dot( vFogRay, viewMatrix[ 1 ].xyz ) );
		float layer = climb / mix( 110.0, 26.0, clamp( airSun.w, 0.0, 1.0 ) );
		float hazePath = fogDensity * vFogDepth * ( layer > .001 ? ( 1.0 - exp( - layer ) ) / layer : 1.0 );
		float fogFactor = 1.0 - exp( - hazePath * hazePath );`,
  )
  swap(
    'fog_fragment',
    'gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );',
    `float toSun = dot( normalize( vFogRay ), airSun.xyz );
	vec3 hazeColor = fogColor * mix( vec3( 1.0 ), mix( vec3( .77, .87, 1.0 ), vec3( 1.16, 1.0, .77 ), smoothstep( -.75, .95, toSun ) ), airSun.w );
	float upward = smoothstep( .02, .3, dot( normalize( vFogRay ), viewMatrix[ 1 ].xyz ) );
	hazeColor *= mix( vec3( 1.0 ), vec3( .74, .88, 1.04 ), airSun.w * upward * ( 1.0 - .7 * smoothstep( .3, .95, toSun ) ) );
	// A rain sky darkens quickly above the roofs, and so must the air in
	// front of a tower, or it stands there white. Mist, which is warm, does not.
	hazeColor *= 1.0 - .52 * upward * ( 1.0 - airSun.w ) * smoothstep( 1.05, 1.5, fogColor.b / max( fogColor.r, .001 ) );
	gl_FragColor.rgb = mix( gl_FragColor.rgb, hazeColor, fogFactor );`,
  )
  // A triangle of no area has no normal, and its light is not a number. The
  // old eight-bit picture turned that to black. One of many ranges keeps it,
  // and the glare and the exposure would spread it, so stop it here.
  swap('opaque_fragment', 'gl_FragColor = vec4( outgoingLight, diffuseColor.a );', `
if(!(outgoingLight.r+outgoingLight.g+outgoingLight.b<1e4)) outgoingLight=vec3(0.);
gl_FragColor = vec4( max(outgoingLight,vec3(0.)), diffuseColor.a );`)
}
alter()

// Give every material the shared uniforms as its shader is made. Many
// materials here set `onBeforeCompile` themselves, so the property is
// answered from the prototype: the material's own function runs, then the
// uniforms are added. Its program is still filed under its own text.
const own = Symbol('own patch')
const nothing = () => {}
const lend = (shader) => {
  Object.assign(shader.uniforms, air)
  // A gap opens in a press that stands before Will, never in a person. The
  // cloth, faces and hair of every figure share this uniform.
  if (shader.fragmentShader.includes('lookSkinTone')) shader.fragmentShader = '#define KEPT_WHOLE\n' + shader.fragmentShader
}
// Each patch has one wrapped form, so that materials given the same patch
// still answer with the same function, and one copied from another material
// is known for what it was.
const wrapped = new WeakMap(), inside = new WeakMap([[lend, undefined], [nothing, undefined]])
Object.defineProperty(T.Material.prototype, 'onBeforeCompile', {
  configurable: true,
  get() {
    const patch = this[own]
    if (!patch) return this.isMeshDepthMaterial || this.isMeshDistanceMaterial ? nothing : lend
    let both = wrapped.get(patch)
    if (!both) {
      both = function (shader, renderer) {
        patch.call(this, shader, renderer)
        lend(shader)
      }
      wrapped.set(patch, both)
      inside.set(both, patch)
    }
    return both
  },
  set(patch) {
    this[own] = inside.has(patch) ? inside.get(patch) : patch
  },
})
// Whether a material changes its own shader, besides the light added here.
export const patched = (material) => !!material[own]
T.Material.prototype.customProgramCacheKey = function () {
  return this[own] ? this[own].toString() : ''
}

// --- the views from the sun and from above -------------------------------

const plainDepth = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide })
plainDepth.name = 'Far caster'
const sunDepth = plainDepth.clone()
sunDepth.polygonOffset = true
sunDepth.polygonOffsetFactor = 2.2
sunDepth.polygonOffsetUnits = 3

// The houses are gathered into a scene of their own, as stand-ins that
// share the geometry and the place of the originals.
function gathering(scene) {
  const stand = new T.Scene()
  stand.matrixWorldAutoUpdate = false
  const pairs = new Map()
  const sphere = new T.Sphere(), place = new T.Vector3()
  let altered = false
  // A row of houses is kept twice, plain for a distance and fine for near by
  // (places/fronts.js). Take the plain one always, so that nothing changes
  // here as the two are exchanged, and there is far less to draw.
  function look(o, lamps, plain = false) {
    const massing = o.userData.massing
    if (massing === 'fine') return
    if (massing === 'plain') plain = true
    else if (!o.visible) return
    if (o.isMesh) {
      if (o.isInstancedMesh) {
        if (o.name === 'Door lanterns') lamps.push(o)
      } else if ((o.castShadow || plain) && !o.isSkinnedMesh && !o.customDepthMaterial && o.geometry?.attributes.position) {
        const m = o.material, g = o.geometry
        if (!Array.isArray(m) && !(m.alphaTest > 0) && !m.transparent) {
          if (!g.boundingSphere) g.computeBoundingSphere()
          // Some geometry is stored small and scaled up by its mesh.
          const size = g.boundingSphere.radius * Math.max(o.scale.x, o.scale.y, o.scale.z)
          if (size > 2.6 && !o.userData.moves) seen.push(o)
        }
      }
    }
    if (o.isSkinnedMesh || o.isBone) return
    for (const c of o.children) look(c, lamps, plain)
  }
  const seen = []
  return {
    stand,
    lanterns: [],
    // Look over the town again. True when a house has come, gone or moved
    // near `eye` since the views were last drawn. Rows of houses are built
    // and dropped at the rim of what is kept all the time Will walks, and
    // those can wait until he has gone far enough for the next views.
    scan(eye) {
      seen.length = this.lanterns.length = 0
      for (const c of scene.children) look(c, this.lanterns)
      const near = (p) => {
        const s = sphere.copy(p.geometry.boundingSphere).applyMatrix4(p.matrixWorld)
        return Math.hypot(s.center.x - eye.x, s.center.z - eye.z) - s.radius < 95
      }
      for (const o of seen) {
        let p = pairs.get(o)
        if (!p) {
          // Newly built, and perhaps not yet put in its place.
          o.updateWorldMatrix(true, false)
          p = new T.Mesh(o.geometry, plainDepth)
          p.matrixAutoUpdate = false
          p.matrixWorldAutoUpdate = false
          p.matrixWorld = o.matrixWorld
          p.stood = new T.Vector3(NaN, 0, 0)
          pairs.set(o, p)
          stand.add(p)
        } else if (p.geometry !== o.geometry) {
          p.geometry = o.geometry
          p.stood.x = NaN
        }
        if (!altered && !(place.setFromMatrixPosition(p.matrixWorld).distanceToSquared(p.stood) < 1e-4) && near(p)) altered = true
        p.kept = true
      }
      for (const [o, p] of pairs)
        if (p.kept) p.kept = false
        else {
          if (!altered && !Number.isNaN(p.stood.x) && near(p)) altered = true
          stand.remove(p)
          pairs.delete(o)
        }
      return altered
    },
    // The views are about to be drawn of the houses as they stand.
    drawn() {
      altered = false
      for (const p of pairs.values()) p.stood.setFromMatrixPosition(p.matrixWorld)
    },
    // Something taken down since the last look must not be drawn again.
    standing() {
      for (const [o, p] of pairs) {
        let top = o
        while (top.parent) top = top.parent
        p.visible = top === scene
      }
    },
    dress(material) {
      for (const p of pairs.values()) p.material = material
    },
    get size() {
      return pairs.size
    },
  }
}

const quad = new T.PlaneGeometry(2, 2)
const flat = `out vec2 uvs; void main(){uvs=uv;gl_Position=vec4(position.xy,0.,1.);}`

// Heights from the view from above. A house's eaves reach over the street
// and would close an alley, so every top is drawn in by half a metre.
const levelling = `
precision highp float;
in vec2 uvs;
out vec4 land;
uniform highp sampler2D above, ground;
uniform vec2 heights;
uniform float texel;
float top(vec2 p){ float d=texture(above,p).r; return d>=1. ? -1e3 : heights.x-d*heights.y; }
void main(){
  float g=texture(ground,uvs*${((GROUND - 1) / GROUND).toFixed(6)}+${(0.5 / GROUND).toFixed(6)}).r;
  float h=top(uvs);
  for(int i=-1;i<2;i++) for(int j=-1;j<2;j++) h=min(h,top(uvs+vec2(i,j)*texel));
  land=vec4(max(h,g),g,0.,1.);
}`

// One level of the box. From each cell look along sixteen lines across the
// land. Along a line the houses hide the sky up to some height, and what
// hides it is a wall, a roof or the ground, in sun or in shade.
const gather = `
precision highp float;
precision highp sampler3D;
layout(location=0) out vec4 outSky;
layout(location=1) out vec4 outGlow;
layout(location=2) out vec4 outWay;
uniform sampler2D land;
uniform vec4 landBox;
uniform highp sampler2DShadow farSun;
uniform mat4 farMatrix;
uniform sampler3D airSky, airGlow, airWay;
uniform vec4 airBox;
uniform vec2 corner;
uniform float level, wetness, hours;
uniform vec3 sunDir, sunLight, skyLight, farAir;
uniform vec4 lamps[${LAMPS}];
uniform int lampCount;
const int LINES=16, STEPS=11;
const vec3 LUM=vec3(.24,.68,.08);
vec2 landAt(vec2 p){ return textureLod(land,(p-landBox.xy)*landBox.z,0.).rg; }
float sunAt(vec3 p){
  vec3 q=(farMatrix*vec4(p,1.)).xyz;
  if(any(greaterThan(abs(q.xy-.5),vec2(.495)))) return 1.;
  return texture(farSun,q);
}
// The light that was already in the air last time round, on a surface at p.
vec3 before(vec3 p,vec3 n){
  if(airBox.w<=0.) return skyLight*(.5+.4*n.y);
  vec3 q=p+n*${CELL.toFixed(2)};
  q.y=clamp(q.y,airBox.y-${(RISE / 2 - CELL * 0.5).toFixed(3)},airBox.y+${(RISE / 2 - CELL * 0.5).toFixed(3)});
  vec2 far=abs(q.xz-airBox.xz);
  if(max(far.x,far.y)>${(SPAN / 2 - 4).toFixed(1)}) return skyLight*(.4+.4*n.y);
  q=(q*${box}).xzy;
  vec4 s=textureLod(airSky,q,0.);
  vec3 g=textureLod(airGlow,q,0.).rgb, w=textureLod(airWay,q,0.).xyz*2.-1.;
  return skyLight*max(0.,s.w+2.*dot(s.xyz*2.-1.,n))+g*max(0.,1.+1.8*dot(w,n));
}
vec3 moment(float e){
  float s=sin(e),c=cos(e);
  return vec3(s,.5*(e+s*c),.5*s*s);
}
void main(){
  vec2 cell=floor(gl_FragCoord.xy);
  cell=corner+mod(cell-corner,${WIDE.toFixed(1)});
  vec3 p=vec3((cell.x+.5)*${CELL.toFixed(2)},level,(cell.y+.5)*${CELL.toFixed(2)});
  vec2 h=landAt(p.xz);
  p.y=max(p.y,h.y+.55);
  // A cell inside a house takes its place at the nearest open air, so that
  // the house's outer walls are lit by the street they face.
  float buried=0.;
  if(p.y<h.x-.15){
    buried=9.;
    vec2 to=vec2(0.);
    for(int r=0;r<6 && buried>8.;r++){
      float reach=r==0?.8:r==1?1.5:r==2?2.3:r==3?3.3:r==4?4.6:6.3;
      float best=1e3;
      for(int a=0;a<12;a++){
        float t=(float(a)+.5*float(r&1))*.5235988;
        vec2 d=vec2(cos(t),sin(t))*reach;
        vec2 there=landAt(p.xz+d);
        if(p.y>there.x-.1 && there.x-there.y<best){ best=there.x-there.y; to=d*1.12; buried=reach; }
      }
    }
    if(buried<8.) p.xz+=to;
    p.y=max(p.y,landAt(p.xz).y+.55);
  }
  float open=0.;
  vec3 openWay=vec3(0.), glow=vec3(0.), way=vec3(0.);
  const float wedge=6.2831853/float(LINES);
  for(int a=0;a<LINES;a++){
    float t=(float(a)+.5)*wedge;
    vec2 d=vec2(cos(t),sin(t));
    float e=-1.5707963, was=landAt(p.xz).x, s0=0., s=.8;
    vec3 m0=moment(e);
    for(int i=0;i<STEPS;i++){
      vec2 q=p.xz+d*s;
      vec2 g=landAt(q);
      float up=atan(g.x-p.y,s);
      if(up>e+.004){
        vec3 m1=moment(up);
        float solid=m1.x-m0.x;
        vec3 toward=vec3(d.x*(m1.y-m0.y),m1.z-m0.z,d.y*(m1.y-m0.y));
        bool wall=g.x-was>(s-s0)*.9;
        float raised=smoothstep(1.2,2.6,g.x-g.y);
        // Look at one spot of the wall, high on one line and low on the
        // next, so that the edge of the sunlight is found between them.
        float mid=mix(max(e,atan(was-p.y,s)),up,(a&1)==0?.28:.74);
        vec3 spot,n,paint;
        if(wall){
          float back=min(.9,(s-s0)*.5);
          spot=vec3(q.x-d.x*back,p.y+s*tan(mid),q.y-d.y*back);
          n=vec3(-d.x,0.,-d.y);
          // Plaster and oak above, brick and boards mixed in, by the plot.
          float kind=fract(sin(dot(floor(q*.16),vec2(12.99,78.23)))*43758.5);
          paint=mix(vec3(.50,.415,.30),vec3(.36,.235,.155),step(.74,kind));
        }else{
          vec2 on=p.xz+d*mix(s0,s,.5);
          spot=vec3(on.x,mix(was,g.x,.5)+.12,on.y);
          n=vec3(0.,1.,0.);
          paint=mix(vec3(.215,.175,.13)*(1.-.45*wetness),vec3(.235,.135,.088),raised);
        }
        float facing=max(0.,dot(n,sunDir));
        vec3 light=before(spot,n);
        if(facing>0.) light+=sunLight*facing*sunAt(spot+n*.12);
        vec3 back=paint*light;
        // Lit rooms, by the same count the window glass uses.
        if(wall && hours>.02){
          float room=fract(sin(floor(spot.y/2.89)*91.8+floor((spot.x+spot.z)*.156))*713.39);
          float low=smoothstep(.4,1.,spot.y-g.y)*(1.-smoothstep(6.5,9.,spot.y-g.y));
          back+=vec3(2.3,1.02,.32)*hours*low*step(.64,room)*.06*3.14159;
        }
        glow+=back*solid;
        way+=toward*dot(back,LUM);
        e=up; m0=m1;
      }
      was=g.x; s0=s;
      s=s*1.42+.42;
    }
    // Above the last house there is sky; a gap below the horizon is far off
    // ground in haze.
    if(e<0.){
      vec3 m1=moment(0.);
      vec3 back=farAir*.5;
      glow+=back*(m1.x-m0.x);
      way+=vec3(d.x*(m1.y-m0.y),m1.z-m0.z,d.y*(m1.y-m0.y))*dot(back,LUM);
      m0=m1;
    }
    vec3 m1=vec3(1.,.7853982,.5);
    open+=m1.x-m0.x;
    openWay+=vec3(d.x*(m1.y-m0.y),m1.z-m0.z,d.y*(m1.y-m0.y));
  }
  // Means over the whole sphere.
  const float share=wedge/12.5663706;
  open*=share; openWay*=share; glow*=share; way*=share;
  for(int i=0;i<lampCount;i++){
    vec3 v=lamps[i].xyz-p;
    float r2=dot(v,v);
    if(r2>420.) continue;
    float r=sqrt(r2);
    float seen=1.;
    for(int k=1;k<7;k++){
      vec3 q=p+v*(float(k)/7.);
      seen*=smoothstep(-.5,.35,q.y-landAt(q.xz).x+.2);
    }
    // Near a lantern its own light is worked out at each point
    // (lanterns.js). This is what the walls about it give back.
    vec3 back=vec3(1.,.55,.215)*(lamps[i].w*seen*.25/(r2+4.)*(1.-smoothstep(200.,420.,r2)));
    glow+=back;
    way+=v/max(r,.01)*dot(back,LUM);
  }
  float dim=buried>0. ? exp(-.26*max(0.,buried-1.6)) : 1.;
  open*=dim; openWay*=dim; glow*=mix(1.,dim,.7);
  float weight=dot(glow,LUM);
  outSky=vec4(openWay*.5+.5,open);
  outGlow=vec4(min(glow,vec3(16.)),1.);
  outWay=vec4(clamp(way/max(weight,1e-4)*mix(1.,dim,.7),-1.,1.)*.5+.5,1.);
}`

export function radiance(renderer, scene) {
  const gl = renderer.getContext()
  const floats = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float')
  const town = gathering(scene)
  let ready = false, parts = null

  function make() {
    const depthView = (size, compare) => {
      const map = new T.WebGLRenderTarget(size, size, { format: T.RedFormat, type: T.UnsignedByteType, generateMipmaps: false, depthTexture: new T.DepthTexture(size, size, T.UnsignedIntType) })
      const d = map.depthTexture
      d.compareFunction = compare ? T.LessEqualCompare : null
      d.minFilter = d.magFilter = compare ? T.LinearFilter : T.NearestFilter
      map.scissorTest = true
      return map
    }
    const volume = () => {
      const v = new T.WebGL3DRenderTarget(WIDE, WIDE, HIGH, { depthBuffer: false, generateMipmaps: false })
      v.textures = [T.UnsignedByteType, T.HalfFloatType, T.UnsignedByteType].map((type) => {
        const t = new T.Data3DTexture(null, WIDE, WIDE, HIGH)
        t.type = type
        t.format = T.RGBAFormat
        t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping
        t.minFilter = t.magFilter = T.LinearFilter
        t.isRenderTargetTexture = true
        t.renderTarget = v
        return t
      })
      return v
    }
    const size = 2048
    const camera = () => {
      const c = new T.OrthographicCamera(-FAR, FAR, FAR, -FAR, 1, 420)
      c.matrixAutoUpdate = false
      c.matrixWorldAutoUpdate = false
      return c
    }
    const land = () => new T.WebGLRenderTarget(LAND, LAND, { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter })
    const ground = new T.DataTexture(new Float32Array(GROUND * GROUND), GROUND, GROUND, T.RedFormat, T.FloatType)
    // Heights are read half way between texels, so blend them by hand where
    // the card cannot.
    ground.minFilter = ground.magFilter = renderer.extensions.has('OES_texture_float_linear') ? T.LinearFilter : T.NearestFilter
    const half = { above: val(null), ground: val(ground), heights: val(new T.Vector2()), texel: val(1 / LAND) }
    const cells = {
      ...Object.fromEntries(['airSky', 'airGlow', 'airWay', 'airBox', 'farSun', 'farMatrix'].map((k) => [k, val(null)])),
      land: val(null), landBox: val(new T.Vector4()), corner: val(new T.Vector2()), level: val(0), wetness: val(0), hours: val(0),
      sunDir: val(new T.Vector3()), sunLight: val(new T.Color()), skyLight: val(new T.Color()), farAir: val(new T.Color()),
      lamps: val(Array.from({ length: LAMPS }, () => new T.Vector4())), lampCount: val(0),
    }
    cells.airBox.value = new T.Vector4()
    cells.farMatrix.value = new T.Matrix4()
    const pass = (fragmentShader, uniforms) => {
      const m = new T.Mesh(quad, new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: flat, fragmentShader, uniforms, depthTest: false, depthWrite: false }))
      m.frustumCulled = false
      return m
    }
    return {
      size,
      sun: [0, 1].map(() => ({ map: depthView(size, true), matrix: new T.Matrix4() })),
      above: depthView(LAND, false),
      land: [0, 1].map(() => ({ map: land(), box: new T.Vector4() })),
      air: [volume(), volume()],
      ground, half, cells,
      level: pass(levelling, half),
      gather: pass(gather, cells),
      sunCamera: camera(), topCamera: camera(), screen: new T.Camera(),
      front: 0, airFront: 0,
    }
  }

  // Draw one strip of a view: the camera looks through a slice of its box
  // and writes to the same slice of the map.
  function strip(map, camera, i, count, material) {
    const size = map.width, from = Math.floor((i * size) / count), to = Math.floor(((i + 1) * size) / count)
    camera.left = -FAR + (2 * FAR * from) / size
    camera.right = -FAR + (2 * FAR * to) / size
    camera.updateProjectionMatrix()
    map.viewport.set(from, 0, to - from, size)
    map.scissor.set(from, 0, to - from, size)
    town.dress(material)
    renderer.setRenderTarget(map)
    renderer.render(town.stand, camera)
  }

  const STRIPS = 10, TOPS = 5
  const drawn = { at: new T.Vector3(1e9, 0, 0), sun: new T.Vector3() }
  const across = new T.Vector3(), up = new T.Vector3(), aim = new T.Vector3()
  const basis = new T.Matrix4()
  let job = null, sweep = null, due = 0, tick = 0, first = true, stale = false, rested = 1000
  const colour = new T.Color(), before = { sun: new T.Color(), sky: new T.Color(), hours: 0, wet: 0, lamps: '' }

  // Settle where the next views look from. Both are held to whole texels, so
  // an unmoved wall falls on the same texels every time.
  function begin(eye, sunDir) {
    const back = 1 - parts.front
    const S = parts.sun[back], cam = parts.sunCamera
    const texel = (2 * FAR) / parts.size
    aim.set(eye.x, heightAt(eye.x, eye.z) + 4, eye.z)
    across.set(0, 1, 0).cross(sunDir).normalize()
    up.crossVectors(sunDir, across)
    for (const axis of [across, up]) {
      const s = aim.dot(axis)
      aim.addScaledVector(axis, Math.round(s / texel) * texel - s)
    }
    basis.makeBasis(across, up, sunDir)
    basis.setPosition(aim.x + sunDir.x * 230, aim.y + sunDir.y * 230, aim.z + sunDir.z * 230)
    cam.matrixWorld.copy(basis)
    cam.matrixWorldInverse.copy(basis).invert()
    cam.left = -FAR
    cam.right = FAR
    cam.updateProjectionMatrix()
    S.matrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse)

    // From above, with north up the map: x runs along u and z along v.
    const step = (2 * FAR) / LAND, top = parts.topCamera
    const x = Math.round(eye.x / step) * step, z = Math.round(eye.z / step) * step, y = 230
    basis.set(1, 0, 0, x, 0, 0, 1, y, 0, 1, 0, z, 0, 0, 0, 1)
    // Mirrored, which the two-sided material does not mind.
    top.matrixWorld.copy(basis)
    top.matrixWorldInverse.copy(basis).invert()
    parts.half.heights.value.set(y - top.near, top.far - top.near)
    const L = parts.land[back]
    L.box.set(x - FAR, z - FAR, 1 / (2 * FAR), 0)
    const data = parts.ground.image.data
    for (let j = 0; j < GROUND; j++)
      for (let i = 0; i < GROUND; i++)
        data[j * GROUND + i] = heightAt(x - FAR + (2 * FAR * i) / (GROUND - 1), z - FAR + (2 * FAR * j) / (GROUND - 1))
    parts.ground.needsUpdate = true
    drawn.at.copy(eye)
    drawn.sun.copy(sunDir)
    return { back, step: 0 }
  }

  function advance() {
    const { back } = job
    if (job.step < STRIPS) strip(parts.sun[back].map, parts.sunCamera, job.step, STRIPS, sunDepth)
    else if (job.step < STRIPS + TOPS) strip(parts.above, parts.topCamera, job.step - STRIPS, TOPS, plainDepth)
    else {
      parts.half.above.value = parts.above.depthTexture
      renderer.setRenderTarget(parts.land[back].map)
      renderer.render(parts.level, parts.screen)
      parts.front = back
      air.farSun.value = parts.sun[back].map.depthTexture
      air.farMatrix.value.copy(parts.sun[back].matrix)
      air.farGrain.value.y = 1 / parts.size
      job = null
      return
    }
    job.step++
  }

  function layer(eye, light, whole = false) {
    const { cells } = parts
    if (!sweep) {
      sweep = { k: 0, half: 0, corner: [Math.round(eye.x / CELL) - WIDE / 2, Math.round(eye.z / CELL) - WIDE / 2] }
      // The floor of the box follows the ground in steps of two cells.
      const floor = Math.floor((heightAt(eye.x, eye.z) - 6) / (2 * CELL)) * 2
      sweep.floor = floor
      const old = parts.air[parts.airFront].textures
      cells.airSky.value = old[0]
      cells.airGlow.value = old[1]
      cells.airWay.value = old[2]
      cells.airBox.value.copy(air.airBox.value)
      cells.airBox.value.w = first ? 0 : 1
      cells.corner.value.set(...sweep.corner)
      cells.sunDir.value.copy(light.sunDir)
      cells.sunLight.value.copy(light.sun)
      cells.skyLight.value.copy(light.sky)
      cells.farAir.value.copy(light.haze)
      cells.wetness.value = light.wet
      cells.hours.value = light.hours
      let n = 0
      for (const [x, y, z, power] of light.lamps(LAMPS)) cells.lamps.value[n++].set(x, y, z, power)
      cells.lampCount.value = n
    }
    cells.farSun.value = air.farSun.value
    cells.farMatrix.value.copy(air.farMatrix.value)
    cells.land.value = parts.land[parts.front].map.texture
    cells.landBox.value.copy(parts.land[parts.front].box)
    const target = parts.air[1 - parts.airFront]
    const k = sweep.floor + sweep.k
    cells.level.value = (k + 0.5) * CELL
    // Half a level at a time, which keeps the work of any frame small.
    const part = whole ? WIDE : WIDE / 2
    target.scissorTest = true
    target.viewport.set(0, 0, WIDE, WIDE)
    target.scissor.set(0, sweep.half * part, WIDE, part)
    renderer.setRenderTarget(target, ((k % HIGH) + HIGH) % HIGH)
    renderer.render(parts.gather, parts.screen)
    if (!whole && !sweep.half) {
      sweep.half = 1
      return
    }
    sweep.half = 0
    if (++sweep.k < HIGH) return
    parts.airFront = 1 - parts.airFront
    const t = target.textures
    air.airSky.value = t[0]
    air.airGlow.value = t[1]
    air.airWay.value = t[2]
    air.airBox.value.set((sweep.corner[0] + WIDE / 2) * CELL, (sweep.floor + HIGH / 2) * CELL, (sweep.corner[1] + WIDE / 2) * CELL, air.airBox.value.w)
    first = false
    sweep = null
    due--
  }

  const strength = { air: 0, far: 0 }
  // For the checks: one cell of the box, or the land at a point.
  function peek(texture, layer, x, y, floats) {
    const f = gl.createFramebuffer(), out = floats ? new Float32Array(4) : new Uint8Array(4)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, f)
    const t = renderer.properties.get(texture).__webglTexture
    if (layer === null) gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0)
    else gl.framebufferTextureLayer(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t, 0, layer)
    gl.readPixels(x, y, 1, 1, gl.RGBA, floats ? gl.FLOAT : gl.UNSIGNED_BYTE, out)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null)
    gl.deleteFramebuffer(f)
    renderer.resetState()
    return [...out]
  }
  const mod = (a, n) => ((a % n) + n) % n
  const probe = {
    cell(x, y, z) {
      const [i, k, j] = [x, y, z].map((v) => Math.floor(v / CELL))
      const at = [mod(k, HIGH), mod(i, WIDE), mod(j, WIDE)]
      const [sky, glow, way] = parts.air[parts.airFront].textures
      return { sky: peek(sky, ...at, false).map((v, n) => (n < 3 ? (v / 255) * 2 - 1 : v / 255)), glow: peek(glow, ...at, true).slice(0, 3), way: peek(way, ...at, false).slice(0, 3).map((v) => (v / 255) * 2 - 1) }
    },
    land(x, z) {
      const L = parts.land[parts.front]
      return peek(L.map.texture, null, Math.floor((x - L.box.x) * L.box.z * LAND), Math.floor((z - L.box.y) * L.box.z * LAND), true).slice(0, 2)
    },
    // Draw the views again now, from where they were last drawn.
    redraw() {
      job = begin(drawn.at.clone(), drawn.sun.clone())
      while (job) advance()
      renderer.setRenderTarget(null)
    },
    // The whole height map, for a picture of it.
    plan() {
      const L = parts.land[parts.front], out = new Float32Array(LAND * LAND * 4)
      const f = gl.createFramebuffer()
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, f)
      gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, renderer.properties.get(L.map.texture).__webglTexture, 0)
      gl.readPixels(0, 0, LAND, LAND, gl.RGBA, gl.FLOAT, out)
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null)
      gl.deleteFramebuffer(f)
      renderer.resetState()
      return { size: LAND, box: L.box.toArray(), out }
    },
    get houses() {
      return town.stand.children
    },
    get idle() {
      return !job && !due
    },
  }
  if (globalThis.location?.search.includes('check')) window.airCheck = probe
  return {
    air,
    town,
    get parts() {
      return parts
    },
    // Work a little on whatever is out of date. `light` says what the sky
    // and sun give at this moment, in the units of the scene's own lights.
    update(eye, light) {
      air.airSun.value.set(...light.sunDir, 0).applyMatrix4(light.view).w = light.tint
      strength.air = light.share
      strength.far = light.far
      if (light.lite || !floats) {
        strength.air = strength.far = 0
        return
      }
      parts ??= make()
      const jumped = !ready || drawn.at.distanceToSquared(eye) > 60 ** 2
      const target = renderer.getRenderTarget()
      const { autoUpdate } = renderer.shadowMap
      renderer.shadowMap.autoUpdate = false
      const reset = renderer.info.autoReset
      renderer.info.autoReset = false
      try {
        rested++
        if ((jumped || ++tick % 40 === 0) && town.scan(eye)) stale = true
        const moved = drawn.at.distanceToSquared(eye) > 14 ** 2 || drawn.sun.dot(light.sunDir) < 0.99997
        if (jumped || (!job && (moved || (stale && rested > 90)))) {
          if (!jumped && !stale) town.scan(eye)
          // Light that bounces from a new house settles over two rounds.
          // Ground newly reached has only to be added at the rim.
          due = Math.max(due, stale ? 2 : 1)
          stale = false
          town.drawn()
          job = begin(eye, light.sunDir)
          rested = 0
        }
        if (job) town.standing()
        const { sun, sky } = before
        if (Math.hypot(sun.r - light.sun.r, sun.g - light.sun.g, sky.b - light.sky.b, before.hours - light.hours, before.wet - light.wet) > 0.025) {
          sun.copy(light.sun)
          sky.copy(light.sky)
          before.hours = light.hours
          before.wet = light.wet
          due = Math.max(due, 2)
        }
        // A lantern hung out or left behind. The nearest ones never change
        // at once, so there is no hurry.
        if (light.lampKey !== before.lamps && !sweep && !due && rested > 240) {
          before.lamps = light.lampKey
          due = 1
          rested = 0
        }
        if (jumped) {
          // A new place: settle it all before it is first seen.
          sweep = null
          first = true
          while (job) advance()
          for (let i = 0; i < HIGH * 3; i++) layer(eye, light, true)
          ready = true
          due = 0
        } else if (job) advance()
        // The views first, then the light that is read from them.
        else if (due > 0 && ready) layer(eye, light)
      } finally {
        renderer.setRenderTarget(target)
        renderer.shadowMap.autoUpdate = autoUpdate
        renderer.info.autoReset = reset
      }
    },
    afresh() {
      ready = false
      job = sweep = null
    },
    // Turn the light on for the views of the town, and off after them.
    shine(on) {
      air.airBox.value.w = on && ready ? strength.air : 0
      air.farGrain.value.x = on && ready ? strength.far : 0
    },
  }
}
