// The Thames below Paul's Wharf, and a plain far bank to stand in for
// Bankside until the real one is moved into place. Route.md: about 115 m of
// water in the game, the crossing landing about 40 m downstream of the stair.
import * as T from 'three'
import { Batch } from '../players/geometry.js'
import { stocks, glow, wind } from '../places/craft.js'
import { rng } from '../motion.js'
import { water, stair, axis } from './plan.js'
const { PI, floor } = Math

export const bank = {
  // The face of the far river wall, and the top of the raised bank.
  front: stair.foot - 115,
  top: water + 1.3,
  // Inland the ground lies lower than the bank (Route.md, the Rose yard).
  inland: water + 0.2,
  // Where a wherry would land, downstream of the stair.
  landing: axis + 40,
}

// Far scenery keeps more of its shape through haze than the near streets:
// the fog here never thickens past `most`, so the far bank still shows as a
// pale shape in mist and as a dark one at night.
function distant(material, most) {
  material.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <fog_fragment>',
      `#ifdef USE_FOG
  float thin=min(fogDensity,${most.toFixed(4)});
  gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,1.-exp(-thin*thin*vFogDepth*vFogDepth));
#endif`,
    )
  }
  material.customProgramCacheKey = () => 'distant' + most
  return material
}

// The water: one sheet at the level of ordinary high water, about 2.5 m
// below the head of the stair. It takes the colour of the haze at a glance
// and its own depth below, and fades into the haze up the river.
export function river(group) {
  const geo = new T.PlaneGeometry(1, 1).rotateX(-PI / 2)
  const uniforms = T.UniformsUtils.merge([T.UniformsLib.fog])
  Object.assign(uniforms, { time: wind, glow, ripple: { value: stocks().noise } })
  const material = new T.ShaderMaterial({
    uniforms,
    fog: true,
    vertexShader: `
varying vec3 wpos;
#include <fog_pars_vertex>
void main(){
  vec4 w=modelMatrix*vec4(position,1.);
  wpos=w.xyz;
  vec4 mvPosition=viewMatrix*w;
  gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
}`,
    fragmentShader: `
uniform sampler2D ripple;
uniform float time,glow;
varying vec3 wpos;
#include <fog_pars_fragment>
void main(){
  vec2 p=wpos.xz;
  vec3 a=texture2D(ripple,p*vec2(.019,.047)+vec2(.012,-.003)*time).rgb-.5;
  vec3 b=texture2D(ripple,p*vec2(.061,.12)+vec2(-.006,.014)*time).rgb-.5;
  vec3 n=normalize(vec3((a.x+.6*b.x)*.2,1.,(a.y+.6*b.y)*.2));
  vec3 v=normalize(cameraPosition-wpos);
  float fresnel=pow(1.-max(dot(n,v),0.),3.);
  vec3 deep=mix(vec3(.075,.13,.125),vec3(.13,.17,.15),.5+a.z)*(1.-.82*glow);
  vec3 c=mix(deep,fogColor*vec3(.78,.84,.88)*(1.-.2*glow),.12+.5*fresnel);
  float sun=pow(max(dot(reflect(-v,n),normalize(vec3(-.36,.55,.88))),0.),160.);
  c+=sun*vec3(1.,.82,.58)*.7*(1.-glow);
  #ifdef USE_FOG
  float thin=min(fogDensity,.0035);
  c=mix(c,fogColor,max(1.-exp(-thin*thin*vFogDepth*vFogDepth),smoothstep(-330.,-450.,p.y)));
  #endif
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`,
  })
  const sheet = new T.Mesh(geo, material)
  const x0 = stair.x + 0.5,
    x1 = bank.front - 2,
    z0 = -470,
    z1 = 70
  sheet.scale.set(x0 - x1, 1, z1 - z0)
  sheet.position.set((x0 + x1) / 2, water, (z0 + z1) / 2)
  sheet.name = 'Thames'
  sheet.receiveShadow = true
  group.add(sheet)
  return sheet
}

// Everything on the Surrey side, in one place so a later step can take it
// away in one line: a long low row of houses on a raised bank, the Rose and
// the bear house behind them, St Mary Overy's tower and London Bridge with
// its houses downstream. Plain shapes only.
export function farBank(group) {
  const g = new T.Group()
  g.name = 'Far bank'
  const b = new Batch(),
    lights = new Batch()
  const r = rng(1593)
  const walls = [0xb8a68a, 0xa8926e, 0xc4b59c, 0x93785c, 0xa98e6a, 0x86684e],
    roofs = [0x5d3426, 0x6a3e2e, 0x4f3a30, 0x48403c]
  const { front, top, inland } = bank
  const low = water - 2
  // The river wall and the bank, then the lower ground behind.
  b.box(front - 6, (top + low) / 2, -195, 12, top - low, 520, 0x7f725e)
  b.box(front - 60, (inland + low) / 2, -195, 96, inland - low, 520, 0x5e5a40)
  // A pitched roof over a box, ridge along x or z.
  function house(x, z, w, d, h, y, wall, roof, ridgeX) {
    b.box(x, y + h / 2, z, w, h, d, wall)
    const span = ridgeX ? d : w,
      rise = span * 0.42
    b.local(x, y + h, z, ridgeX ? 0 : PI / 2, () => {
      const L = (ridgeX ? w : d) / 2 + 0.2,
        S = span / 2 + 0.3
      b.add(prism, 0, rise / 2, 0, 2 * L, rise, 2 * S, roof)
    })
  }
  // The Bankside row facing the river, with gaps for the alleys and stairs.
  let z = -455
  while (z < 14) {
    const w = 4.6 + r() * 3,
      h = 5.6 + r() * 3.4,
      d = 7 + r() * 3
    if (Math.abs(z - bank.landing) > 3.5) {
      house(front - 3 - d / 2, z + w / 2, d, w, h, top, walls[floor(r() * 6)], roofs[floor(r() * 4)], r() < 0.7)
      for (let k = 0; k < floor(h / 3); k++)
        lights.box(front - 2.95, top + 1.6 + k * 2.9, z + w / 2 + (r() - 0.5) * w * 0.5, 0.05, 0.9, 0.8, 0xffffff)
    }
    z += w + (r() < 0.18 ? 2.2 : 0.05)
  }
  // Lower back houses and sheds.
  for (let z = -440; z < 0; z += 9 + r() * 8)
    house(front - 17 - r() * 6, z, 6 + r() * 3, 5 + r() * 3, 3.6 + r() * 2.6, inland, walls[floor(r() * 6)], roofs[floor(r() * 4)], r() < 0.5)
  // The Rose: fourteen sides, plastered walls and a thatched ring roof. In
  // October 1593 it is closed to plays, so no flag flies (Rose-records.md).
  const rose = [front - 56, bank.landing]
  b.cyl(rose[0], inland + 4.9, rose[1], 11, 11, 9.8, 0xe8dcc4, 14)
  b.cyl(rose[0], inland + 10.8, rose[1], 7.6, 11.6, 2.4, 0x9c8452, 14)
  b.cyl(rose[0], inland + 12.02, rose[1], 7.6, 7.6, 0.05, 0x4c4234, 14)
  // The bear house, west of the Rose and lower.
  const bear = [front - 46, bank.landing - 44]
  b.cyl(bear[0], inland + 4.3, bear[1], 9, 9, 8.6, 0xd6c6a6, 12)
  b.cyl(bear[0], inland + 9.6, bear[1], 6, 9.6, 2, 0x8f7a4c, 12)
  // St Mary Overy: a long church east of the landing and its crossing tower.
  const ox = front - 22,
    oz = -4
  b.box(ox, inland + 9, oz - 12, 12, 18, 52, 0xcbbda2)
  b.add(prism, ox, inland + 18 + 2.5, oz - 12, 52.6, 5, 12.6, 0x6e7a80, [0, PI / 2, 0])
  b.box(ox, inland + 19, oz, 10, 38, 10, 0xcfc1a5)
  for (const [i, k] of [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ])
    b.box(ox + i * 4.6, inland + 40, oz + k * 4.6, 1, 4, 1, 0xcfc1a5)
  // London Bridge, nearer than it was, from the north bank to the south,
  // on its starlings, with houses along both sides of the roadway.
  const bz = 25,
    deck = water + 7
  b.box((stair.x + front) / 2, deck - 0.6, bz, front - stair.x, 1.2, 12, 0xbcae94)
  for (let x = stair.x - 8; x > front + 4; x -= 10.5) {
    b.box(x, (deck - 1.2 + low) / 2, bz, 5, deck - 1.2 - low, 14, 0xb3a68d)
    b.box(x, water + 0.3, bz, 8, 0.8, 18, 0x8f8470)
  }
  for (const s of [-1, 1])
    for (let x = stair.x - 6; x > front + 6; ) {
      const w = 4 + r() * 3,
        h = 9 + r() * 5
      if (r() > 0.12)
        house(x - w / 2, bz + s * 4.2, w, 4, h, deck, walls[floor(r() * 6)], roofs[floor(r() * 4)], false)
      x -= w + (r() < 0.1 ? 6 : 0.1)
    }
  const material = distant(new T.MeshLambertMaterial({ vertexColors: true }), 0.003)
  b.finish(g, { base: material }, false)
  const lamp = distant(new T.MeshBasicMaterial({ color: 0x000000 }), 0.003)
  lights.finish(g, { base: lamp }, false)
  group.add(g)
  return {
    group: g,
    // Windows go dark by day and glow by night.
    update() {
      const k = Math.min(1, glow.value * 1.1)
      lamp.color.setRGB(0.05 + 1.1 * k, 0.04 + 0.62 * k, 0.03 + 0.2 * k)
    },
  }
}

// A roof shape: a triangular prism, ridge along x, base on y = -0.5.
const prism = (() => {
  const s = new T.Shape([new T.Vector2(-0.5, -0.5), new T.Vector2(0.5, -0.5), new T.Vector2(0, 0.5)])
  const geo = new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false })
  geo.translate(0, 0, -0.5)
  geo.rotateY(PI / 2)
  return geo.toNonIndexed()
})()
