// Timber used inside a house. Texture coordinates run with the stock, so
// the grain follows a turned stool or a diagonal brace. Distances to the
// four cut edges let the light catch a small bevel without subdividing it.
import * as T from 'three'
import { rng } from '../motion.js'
import { texture } from '../rose/fabric.js'

const { min, max, floor, sin, PI } = Math

function boards() {
  // One image supplies colour, pore depth and the ray flecks of oak.
  // Bend the growth lines round the knots instead of stamping a ring on top.
  const rand = rng(9482)
  return texture(1024,512,(g,w,h) => {
    const img = g.createImageData(w,h), a = img.data
    const lines = Float32Array.from({length:h}, () => rand() - 0.5)
    const wave = Float32Array.from({length:w}, (_,x) => sin(2*PI*x/w))
    for(let y=0, k=0; y<h; y++) {
      const sway = sin(4*PI*y/h)
      for(let x=0; x<w; x++,k+=4) {
        const v = (y-154)/h, u = (x-284)/w
        const d = 1/(1+340*(u*u*5+v*v))
        const p = y + wave[x]*(3.6+3*sway) + 1.1*wave[3*x%w] + d*v*339
        const t = p + 2.4*sin(p*.09817) + 0.5*wave[4*x%w]
        const grain = lines[floor(t+h)%h]
        const curl = sin(p*.18408 + 0.3*wave[x])
        const ring = sin(t*.71177)
        const pore = (ring*ring*ring*ring)*max(0,rand()-.62)
        const knot = d*d*(0.7 + sin(35*d)*0.4)
        const value = 130 + 16*curl + 20*grain + 11*ring - 48*pore - knot*111 + 14*(rand()-.5)
        a[k] = value
        a[k+1] = 130 + 38*grain + 22*ring - 159*pore + 12*(rand()-.5)
        a[k+2] = 128
        a[k+3] = 255
      }
    }
    g.putImageData(img,0,0)
    for(let i=0;i<3300;i++){
      g.fillStyle = i%4 ? 'rgba(233,177,244,.26)' : 'rgba(62,46,74,.42)'
      g.beginPath()
      g.ellipse(rand()*w,rand()*h,1+rand()**3*12,0.25+rand()*.76,rand()*.09-.045,0,PI*2)
      g.fill()
    }
  })
}

export function oakMaterial() {
  const map = boards()
  map.colorSpace = T.NoColorSpace
  const m = new T.MeshPhongMaterial({
    side: T.DoubleSide, vertexColors: true, map, bumpMap: map, specular: 0x4f3d29, shininess: 26,
  })
  m.onBeforeCompile = s => {
    s.vertexShader = 'attribute vec4 edges; varying vec4 cut;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ncut=edges*0.000244140625;')
    s.fragmentShader = 'varying vec4 cut;\n' + s.fragmentShader
      .replace('#include <map_fragment>', `
        vec3 oak=texture2D(map,vMapUv).rgb;
        vec2 cuts=min(cut.xy,cut.zw);
        float edge=min(cuts.x,cuts.y);
        float width=max(.00025,fwidth(edge));
        float bevel=(1.-smoothstep(.0003,.0045+width*.54,edge))/(1.+width*96.);
        float rub=(1.-smoothstep(0.,.021,edge))*(.45+.55*oak.g);
        float endgrain=(1.-smoothstep(.0,.017,cuts.x))*(1.-rub);
        float tone=oak.r-.5;
        diffuseColor.rgb*=vec3(.88,.84,.795)+vec3(1.43,1.59,1.75)*tone;
        diffuseColor.rgb*=1.-.22*endgrain+.19*rub;
        diffuseColor.rgb+=vec3(.046,.026,.012)*rub*(.4+oak.g);
      `)
      .replace('#include <normal_fragment_maps>', `
        vec2 slope=vec2(dFdx(edge),dFdy(edge))/width;
        vec2 relief=vec2(dFdx(oak.g),dFdy(oak.g));
        normal=perturbNormalArb(-vViewPosition,normal,.51*bevel*slope+.32*relief,faceDirection);
      `)
      .replace('#include <specularmap_fragment>', `
        #include <specularmap_fragment>
        specularStrength*=.35+.28*oak.b+.34*rub+.67*bevel;
      `)
  }
  return m
}

// BoxGeometry is six groups of four corners, each with its own UVs.
// Copy only a small list of offsets and dimensions during construction.
export function cutBoards(geometry, stock) {
  const uv = geometry.attributes.uv
  const edge = new Uint16Array(4*uv.count)
  edge.fill(65535)
  for(let i=0; i<stock.length; i+=4) {
    const start=stock[i], x=stock[i+1], y=stock[i+2], z=stock[i+3]
    const box = z>0
    const phase=(start*0.618033989)%1, offset=(start*0.4342585)%1
    for(let side=0; side<(box?6:1); side++) {
      const w=box && side<2 ? z : x, h=side===2 || side===3 ? z : y
      const across=h>w
      for(let j=0;j<4;j++){
        const k=start+4*side+j
        const u=box ? j%2 : +(j===1||j===2), v=box ? +(j<2) : +(j>=2)
        const along=across?v*h:u*w, cross=across?u*w:v*h
        uv.setXY(k, phase + along*.52, offset + cross*1.22 + side*.173)
        edge[k*4]=min(65535,along*4096)
        edge[k*4+1]=min(65535,cross*4096)
        edge[k*4+2]=min(65535,(max(w,h)-along)*4096)
        edge[k*4+3]=min(65535,(min(w,h)-cross)*4096)
      }
    }
  }
  geometry.setAttribute('edges',new T.BufferAttribute(edge,4))
}

// Bare tin, brass and worn iron pick up a broad, cool window above a
// warmer room. The same window appears as a thin line on turned glaze.
export function finishVessels(mat, noise, evening, glazed) {
  mat.customProgramCacheKey = () => glazed ? 'lead-glaze' : 'burnished-metal'
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms,{ patina: { value: noise }, evening })
    s.vertexShader = 'varying vec3 turned;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nturned=position;')
    s.fragmentShader = 'varying vec3 turned;uniform sampler2D patina;uniform float evening;\n'+
      s.fragmentShader.replace('#include <specularmap_fragment>',`
        #include <specularmap_fragment>
        vec2 coord=vec2(turned.x+.73*turned.z,turned.y);
        vec2 mottling=vec2(texture2D(patina,coord*.79).r,texture2D(patina,coord*vec2(1.7,7.)).r)-.5;
        diffuseColor.rgb*=1.+dot(mottling,vec2(.5,.16));
        specularStrength*=.78+.67*mottling.x;
      `).replace('#include <opaque_fragment>',`
        vec3 eye=normalize(vViewPosition);
        vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
        float rim=1.-clamp(dot(normal,eye),0.,1.);
        float sky=smoothstep(-.08,.68,ray.y+.13*mottling.x);
        float lightLine=1.-smoothstep(.013,.105,abs(ray.x+ray.z*.39+.056*mottling.y));
        vec3 skyColor=mix(vec3(.69,.83,1.),vec3(.48,.25,.094),evening);
        vec3 light=reflectedLight.indirectDiffuse+reflectedLight.directDiffuse;
        float visible=clamp(.11+dot(light,vec3(1.65)),.11,1.);
        ${glazed ? `
          outgoingLight+=visible*skyColor*(.024*sky+.18*rim*rim*rim+.28*lightLine*sky);
        ` : `
          vec3 tint=sqrt(max(vec3(0.),diffuseColor.rgb));
          outgoingLight*=.74+.23*sky;
          outgoingLight+=visible*tint*(skyColor*(.31*sky+.36*lightLine*sky+.29*rim*rim)
              +vec3(.26,.12,.048)*smoothstep(.4,.85,-ray.y));
        `}
        #include <opaque_fragment>
      `)
  }
}
